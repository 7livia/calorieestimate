/**
 * detectCardAndPlate.ts
 *
 * Frame processor worklet that runs on camera frames (throttled to ~10 fps).
 * Detects a credit card (reference object) and estimates the plate size.
 *
 * Strategy:
 *  1. Downsample the frame to a coarse luminance grid (every STEP-th pixel)
 *  2. Build an edge map from brightness gradients on that grid
 *  3. Flood-fill connected edge regions → bounding-box candidates
 *  4. Score candidates by aspect ratio proximity to a credit card (1.586:1)
 *  5. Once card found, compute px-to-mm scale factor
 *  6. Look for a circle of edge pixels (the plate rim) in a plausible size range
 *
 * Expects <Camera pixelFormat="yuv" /> (supported by every device); 'rgb' also works.
 *
 * Note: for production, replace this with a native VisionCamera plugin
 * wrapping OpenCV (findContours → approxPolyDP, HoughCircles).
 * This JS version works best in good, even lighting on a plain surface.
 */

import type { Frame } from 'react-native-vision-camera';
import type { DetectionResult, BoundingBox } from '../types';

// Credit card dimensions (ISO/IEC 7810 ID-1)
const CARD_WIDTH_MM = 85.6;
const CARD_HEIGHT_MM = 54.0;
const CARD_ASPECT = CARD_WIDTH_MM / CARD_HEIGHT_MM; // ~1.586
const ASPECT_TOLERANCE = 0.12; // ±12% — handles slight perspective skew

// Downsampling factor: analyse every STEP-th pixel in each direction.
// A 1920×1080 frame becomes a 480×270 grid — ~16× less work than full-res.
const STEP = 4;
const EDGE_THRESHOLD = 40; // brightness delta to count as edge

/** The on-screen card guide, in screen points, plus the screen size. */
export interface GuideSpec {
  x: number;
  y: number;
  width: number;
  height: number;
  screenW: number;
  screenH: number;
}

interface Grid {
  edges: Uint8Array;
  gw: number;
  gh: number;
}

/**
 * Converts the on-screen guide into frame pixels — the inverse of how the
 * preview shows the frame: Android frames arrive rotated 90° (landscape) and
 * the preview fills the screen ("cover"), cropping the overflow equally.
 */
function guideToFrame(g: GuideSpec, frameW: number, frameH: number): BoundingBox {
  'worklet';
  const rotate = frameW > frameH && g.screenH > g.screenW;
  const uprightW = rotate ? frameH : frameW;
  const uprightH = rotate ? frameW : frameH;
  const scale = Math.max(g.screenW / uprightW, g.screenH / uprightH);
  const offX = (g.screenW - uprightW * scale) / 2;
  const offY = (g.screenH - uprightH * scale) / 2;
  // screen → upright frame
  const ux = (g.x - offX) / scale;
  const uy = (g.y - offY) / scale;
  const uw = g.width / scale;
  const uh = g.height / scale;
  // upright → raw frame (undo the 90° clockwise rotation)
  if (rotate) {
    return { x: uy, y: frameH - ux - uw, width: uh, height: uw, aspectScore: 0 };
  }
  return { x: ux, y: uy, width: uw, height: uh, aspectScore: 0 };
}

function emptyResult(frameW: number, frameH: number): DetectionResult {
  'worklet';
  return {
    cardDetected: false,
    plateDetected: false,
    cardBox: null,
    plateBox: null,
    pxPerMm: 0,
    plateDiameterMm: 0,
    plateDiameterPx: 0,
    confidence: 0,
    frameWidth: frameW,
    frameHeight: frameH,
  };
}

/**
 * Sample the frame on a STEP-pixel grid and mark high-gradient cells as edges.
 * Works with both pixel formats:
 *  - 'yuv': the buffer starts with the Y (luminance) plane, 1 byte per pixel.
 *    Supported by every camera, so this is what the screen uses.
 *  - 'rgb': 4 bytes per pixel; green channel used as luminance.
 * Uses bytesPerRow because rows are often padded beyond the frame width.
 */
function buildEdgeGrid(frame: Frame): Grid | null {
  'worklet';

  let bytesPerPixel: number;
  let channelOffset: number;
  if (frame.pixelFormat === 'yuv') {
    bytesPerPixel = 1;
    channelOffset = 0;
  } else if (frame.pixelFormat === 'rgb') {
    bytesPerPixel = 4;
    channelOffset = 1; // green ≈ luminance (index +1 in both RGBA and BGRA)
  } else {
    return null;
  }

  let data: Uint8Array;
  try {
    data = new Uint8Array(frame.toArrayBuffer());
  } catch {
    return null;
  }

  const bpr = frame.bytesPerRow;
  const gw = Math.floor(frame.width / STEP);
  const gh = Math.floor(frame.height / STEP);
  const len = data.length;

  const lum = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) {
    const rowStart = gy * STEP * bpr;
    for (let gx = 0; gx < gw; gx++) {
      const idx = rowStart + gx * STEP * bytesPerPixel + channelOffset;
      lum[gy * gw + gx] = idx < len ? data[idx] : 0;
    }
  }

  const edges = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh - 1; gy++) {
    for (let gx = 0; gx < gw - 1; gx++) {
      const i = gy * gw + gx;
      const gxd = Math.abs(lum[i] - lum[i + 1]);
      const gyd = Math.abs(lum[i] - lum[i + gw]);
      if (gxd + gyd > EDGE_THRESHOLD) edges[i] = 1;
    }
  }

  return { edges, gw, gh };
}

/**
 * Flood-fill connected edge regions on the grid and return their bounding
 * boxes in full-frame pixel coordinates, largest first.
 */
function findRectangleCandidates(grid: Grid): BoundingBox[] {
  'worklet';

  const { edges, gw, gh } = grid;
  const total = gw * gh;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const candidates: BoundingBox[] = [];
  const MIN_CELLS = Math.ceil(40 / STEP); // ≥40 px in full-res

  for (let start = 0; start < total; start++) {
    if (!edges[start] || visited[start]) continue;

    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    let minX = gw, maxX = 0, minY = gh, maxY = 0;

    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % gw;
      const cy = (cur - cx) / gw;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;

      // 4-neighbours, with row-wrap checks on left/right
      if (cx > 0 && edges[cur - 1] && !visited[cur - 1]) { visited[cur - 1] = 1; queue[tail++] = cur - 1; }
      if (cx < gw - 1 && edges[cur + 1] && !visited[cur + 1]) { visited[cur + 1] = 1; queue[tail++] = cur + 1; }
      if (cy > 0 && edges[cur - gw] && !visited[cur - gw]) { visited[cur - gw] = 1; queue[tail++] = cur - gw; }
      if (cy < gh - 1 && edges[cur + gw] && !visited[cur + gw]) { visited[cur + gw] = 1; queue[tail++] = cur + gw; }
    }

    const w = maxX - minX;
    const h = maxY - minY;
    if (w > MIN_CELLS && h > MIN_CELLS) {
      candidates.push({
        x: minX * STEP,
        y: minY * STEP,
        width: w * STEP,
        height: h * STEP,
        aspectScore: 0,
      });
    }
  }

  return candidates.sort((a, b) => (b.width * b.height) - (a.width * a.height));
}

/**
 * Score each candidate by how closely its aspect ratio matches a credit card.
 * Returns the best-matching candidate above threshold, or null.
 */
function scoreCardCandidate(candidates: BoundingBox[], near: BoundingBox | null): BoundingBox | null {
  'worklet';

  let best: BoundingBox | null = null;
  let bestScore = 0;

  // Only accept candidates whose centre is in (or close to) the card guide,
  // so a plate rim or table edge elsewhere can't be mistaken for the card
  const mx = near ? near.width * 0.35 : 0;
  const my = near ? near.height * 0.35 : 0;

  for (const c of candidates) {
    if (near) {
      const cx = c.x + c.width / 2;
      const cy = c.y + c.height / 2;
      if (cx < near.x - mx || cx > near.x + near.width + mx ||
          cy < near.y - my || cy > near.y + near.height + my) continue;
    }
    const aspect = c.width / c.height;
    // Check both landscape and portrait orientations
    const diffLandscape = Math.abs(aspect - CARD_ASPECT) / CARD_ASPECT;
    const diffPortrait = Math.abs(aspect - (1 / CARD_ASPECT)) / (1 / CARD_ASPECT);
    const diff = Math.min(diffLandscape, diffPortrait);
    const score = Math.max(0, 1 - diff / ASPECT_TOLERANCE);

    // Small bonus for larger candidates (card should be reasonably large in frame)
    const areaFraction = (c.width * c.height) / (1000 * 1000);
    const sizeBonus = Math.min(areaFraction * 5, 0.3);

    const totalScore = score * 0.8 + sizeBonus;

    if (totalScore > bestScore && score > 0.5) {
      bestScore = totalScore;
      best = { ...c, aspectScore: Math.min(totalScore, 1) };
    }
  }

  return best;
}

/**
 * Look for the largest circle whose rim lands on edge pixels — the plate.
 * A plate is typically 150–400 mm across (side plate → serving platter).
 * The old version only checked that sample points were inside the frame,
 * so it "found" a max-size plate on every frame.
 */
function findPlateCandidate(
  grid: Grid,
  cardBox: BoundingBox,
  pxPerMm: number
): BoundingBox | null {
  'worklet';

  const { edges, gw, gh } = grid;

  // Radii in grid cells
  const minR = (150 * pxPerMm) / 2 / STEP;
  const maxR = (400 * pxPerMm) / 2 / STEP;
  if (minR < 4) return null; // card too small in frame to measure a plate

  const SAMPLES = 24;
  const REQUIRED_HITS = 18; // ≥75% of the rim must sit on an edge
  const CENTER_STEP = 4;    // cells (~16 px)
  const R_STEP = 2;         // cells (~8 px)

  // Edge test with 2-cell tolerance so an off-grid centre / radius still counts
  const isEdgeNear = (x: number, y: number): boolean => {
    'worklet';
    for (let dy = -2; dy <= 2; dy++) {
      const yy = y + dy;
      if (yy < 0 || yy >= gh) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx;
        if (xx < 0 || xx >= gw) continue;
        if (edges[yy * gw + xx]) return true;
      }
    }
    return false;
  };

  const cardX0 = cardBox.x / STEP, cardX1 = (cardBox.x + cardBox.width) / STEP;
  const cardY0 = cardBox.y / STEP, cardY1 = (cardBox.y + cardBox.height) / STEP;

  let bestR = 0;
  let bestCx = 0;
  let bestCy = 0;

  for (let cy = CENTER_STEP; cy < gh - CENTER_STEP; cy += CENTER_STEP) {
    for (let cx = CENTER_STEP; cx < gw - CENTER_STEP; cx += CENTER_STEP) {
      // The plate centre can't be on the card
      if (cx > cardX0 && cx < cardX1 && cy > cardY0 && cy < cardY1) continue;

      // Largest radius that still fits in frame from this centre
      const fitR = Math.min(cx, cy, gw - 1 - cx, gh - 1 - cy, maxR);
      // Search from large to small; only bother if it could beat the best
      for (let r = fitR; r >= minR && r > bestR; r -= R_STEP) {
        let hits = 0;
        for (let s = 0; s < SAMPLES; s++) {
          const a = (s / SAMPLES) * Math.PI * 2;
          const px = Math.round(cx + r * Math.cos(a));
          const py = Math.round(cy + r * Math.sin(a));
          if (isEdgeNear(px, py)) hits++;
          // Early exit once it can no longer reach the threshold
          if (hits + (SAMPLES - 1 - s) < REQUIRED_HITS) break;
        }
        if (hits >= REQUIRED_HITS) {
          bestR = r;
          bestCx = cx;
          bestCy = cy;
          break;
        }
      }
    }
  }

  if (bestR === 0) return null;

  return {
    x: (bestCx - bestR) * STEP,
    y: (bestCy - bestR) * STEP,
    width: bestR * 2 * STEP,
    height: bestR * 2 * STEP,
    aspectScore: 1,
  };
}

// NOTE: keep this LAST. The worklet babel plugin turns functions into variables
// assigned in file order (no hoisting), so every helper it calls must be
// defined above it, or it captures `undefined` ("buildEdgeGrid is not a function").
/**
 * Called from useFrameProcessor — runs in a worklet context.
 * Must be a pure function; no closures over mutable JS state.
 */
export function detectCardAndPlate(frame: Frame, guide?: GuideSpec): DetectionResult {
  'worklet';

  const frameW = frame.width;
  const frameH = frame.height;
  const guideBox = guide ? guideToFrame(guide, frameW, frameH) : null;

  const grid = buildEdgeGrid(frame);
  // No pixel data → nothing we can measure
  if (!grid) return emptyResult(frameW, frameH);

  const candidates = findRectangleCandidates(grid);
  const detected = scoreCardCandidate(candidates, guideBox);

  // Scale reference: the detected card if there is one, otherwise the guide
  // (the user was asked to fit their card into it)
  const ref = detected ?? (guideBox ? { ...guideBox, aspectScore: 0.5 } : null);
  if (!ref) return emptyResult(frameW, frameH);

  // Use the long side so portrait/landscape both work
  const pxPerMm = Math.max(ref.width, ref.height) / CARD_WIDTH_MM;

  // --- Plate: circle of edge pixels in a plausible diameter range ---
  const plateCandidate = findPlateCandidate(grid, ref, pxPerMm);
  const plateDiameterPx = plateCandidate ? plateCandidate.width : 0;
  const plateDiameterMm = plateCandidate ? plateDiameterPx / pxPerMm : 0;

  return {
    cardDetected: !!detected,
    plateDetected: !!plateCandidate,
    cardBox: ref,
    plateBox: plateCandidate,
    pxPerMm,
    plateDiameterMm,
    plateDiameterPx,
    confidence: detected ? detected.aspectScore : 0.5,
    frameWidth: frameW,
    frameHeight: frameH,
    scaleSource: detected ? 'card' : 'guide',
  };
}
