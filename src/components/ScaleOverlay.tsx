// components/ScaleOverlay.tsx
// Card guide over the camera feed: a fixed card-shaped frame the user fits
// their card into. Turns purple once a real card is detected inside it.
// (The plate isn't outlined live — its size is measured and shown after capture.)

import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import type { DetectionResult } from '../types';

// Card proportions (ISO/IEC 7810 ID-1): 85.6 × 54 mm
const CARD_ASPECT = 85.6 / 54;

/** Where the guide sits on screen (screen points). Shared with the detector. */
export function getCardGuide(screenW: number, screenH: number) {
  const width = Math.round(screenW * 0.6);
  const height = Math.round(width / CARD_ASPECT);
  return {
    x: Math.round((screenW - width) / 2),
    y: Math.round(screenH - height - 210), // above the capture button; plate goes above it
    width,
    height,
    screenW,
    screenH,
  };
}

interface Props {
  detection: DetectionResult | null;
  pulseAnim: Animated.Value;
  screenW: number;
  screenH: number;
}

export function ScaleOverlay({ detection, pulseAnim, screenW, screenH }: Props) {
  const g = getCardGuide(screenW, screenH);
  const found = !!detection?.cardDetected;
  const color = found ? '#c084fc' : 'rgba(255,255,255,0.85)';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Plate hint above the guide */}
      <View style={[styles.plateHint, { top: g.y - 44, width: screenW }]}>
        <Text style={styles.plateHintText}>🍽  Plate above the card</Text>
      </View>

      <Animated.View
        style={[
          styles.guide,
          {
            left: g.x,
            top: g.y,
            width: g.width,
            height: g.height,
            borderColor: found ? '#c084fc' : 'rgba(255,255,255,0.35)',
            backgroundColor: found ? 'rgba(192,132,252,0.12)' : 'transparent',
            transform: [{ scale: found ? pulseAnim : 1 }],
          },
        ]}
      >
        {/* Corner brackets */}
        <View style={[styles.corner, styles.tl, { borderColor: color }]} />
        <View style={[styles.corner, styles.tr, { borderColor: color }]} />
        <View style={[styles.corner, styles.bl, { borderColor: color }]} />
        <View style={[styles.corner, styles.br, { borderColor: color }]} />
        <Text style={[styles.guideText, { color }]}>
          {found ? '✓ Card found' : 'Fit your card here'}
        </Text>
      </Animated.View>
    </View>
  );
}

const C = 22;
const styles = StyleSheet.create({
  guide: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideText: { fontSize: 13, fontWeight: '700', letterSpacing: 0.3 },
  corner: { position: 'absolute', width: C, height: C, borderWidth: 3 },
  tl: { top: -2, left: -2, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 10 },
  tr: { top: -2, right: -2, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 10 },
  bl: { bottom: -2, left: -2, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 10 },
  br: { bottom: -2, right: -2, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 10 },
  plateHint: { position: 'absolute', left: 0, alignItems: 'center' },
  plateHintText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
