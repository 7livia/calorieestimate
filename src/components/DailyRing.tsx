// components/DailyRing.tsx
// Heart-shaped progress tracker showing today's calorie intake vs goal.
// The outline fills clockwise from the top dip of the heart as you eat;
// colour shifts purple → amber (>80%) → red (over goal).
// Shape: classic parametric heart curve, sampled into a polyline so we can
// draw any fraction of its length — no external library needed.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

interface Props {
  consumed: number;
  goal: number;
  min: number;
  max: number;
}

const WIDTH = 240;
const STROKE = 15;
const SAMPLES = 240;

// ─── Heart geometry (computed once) ──────────────────────────────
// x = 16 sin³t,  y = 13 cos t − 5 cos 2t − 2 cos 3t − cos 4t
// t = 0 is the top dip; increasing t goes down the right side, then back up the left.
const HEART = (() => {
  const raw: [number, number][] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const t = (i / SAMPLES) * 2 * Math.PI;
    raw.push([
      16 * Math.pow(Math.sin(t), 3),
      -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    ]);
  }
  const xs = raw.map(p => p[0]);
  const ys = raw.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = (WIDTH - STROKE) / (maxX - minX);
  const height = (maxY - minY) * scale + STROKE;

  const pts = raw.map(([x, y]) => [
    (x - minX) * scale + STROKE / 2,
    (y - minY) * scale + STROKE / 2,
  ] as [number, number]);

  // Cumulative length along the outline
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return { pts, cum, total: cum[cum.length - 1], height };
})();

const HEIGHT = HEART.height;

/** SVG path covering `fraction` (0–1) of the heart outline. */
function heartPath(fraction: number): string {
  const { pts, cum, total } = HEART;
  const target = Math.min(Math.max(fraction, 0), 1) * total;
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] >= target) {
      const r = (target - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * r;
      const y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * r;
      return `${d} L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    d += ` L ${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`;
  }
  return d;
}

const TRACK_PATH = heartPath(1);

export function DailyRing({ consumed, goal, min, max }: Props) {
  const safeGoal = goal > 0 ? goal : 1;
  const fraction = Math.min(consumed / safeGoal, 1);
  const pct = Math.round((consumed / safeGoal) * 100);
  const remaining = Math.max(goal - consumed, 0);
  const isOver = consumed > goal;

  const arcColor = isOver ? '#f87171' : pct > 80 ? '#fbbf24' : '#c084fc';
  const progressPath = fraction > 0.002 ? heartPath(fraction) : null;

  return (
    <View style={styles.container}>
      <Svg width={WIDTH} height={HEIGHT}>
        {/* Track */}
        <Path
          d={TRACK_PATH}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Progress */}
        {progressPath && (
          <Path
            d={progressPath}
            fill="none"
            stroke={arcColor}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {/* Start / goal marker at the top dip */}
        <Circle
          cx={HEART.pts[0][0]}
          cy={HEART.pts[0][1]}
          r={3}
          fill="rgba(255,255,255,0.3)"
        />
      </Svg>

      {/* Centre text — sits in the wide upper part of the heart */}
      <View style={styles.centerContent}>
        <Text style={[styles.consumedNum, { color: arcColor }]}>
          {consumed.toLocaleString()}
        </Text>
        <Text style={styles.consumedLabel}>cal eaten</Text>
        <Text style={styles.remainingNum}>
          {isOver ? `${(consumed - goal).toLocaleString()} over` : remaining.toLocaleString()}
        </Text>
        <Text style={styles.remainingLabel}>
          {isOver ? 'goal' : 'remaining'}
        </Text>
      </View>

      {/* Goal label at top */}
      <View style={styles.goalBubble}>
        <Text style={styles.goalBubbleText}>Goal {goal.toLocaleString()}</Text>
      </View>

      {/* Range indicator below */}
      <View style={styles.rangeRow}>
        <Text style={styles.rangeText}>Range: {min.toLocaleString()}–{max.toLocaleString()} cal</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
  },
  centerContent: {
    position: 'absolute',
    top: HEIGHT * 0.3, // below the top dip, in the wide part of the heart
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  consumedNum: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  consumedLabel: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
  },
  dividerLine: {
    width: 24,
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.15)',
    marginVertical: 4,
  },
  remainingNum: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 6,
  },
  remainingLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
  },
  goalBubble: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  goalBubbleText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    fontWeight: '500',
  },
  rangeRow: {},
  rangeText: {
    color: 'rgba(255,255,255,0.25)',
    fontSize: 11,
  },
});