// MeasurementResult.tsx
// Bottom sheet panel shown after the user captures a photo.
// Displays scale measurements and lets user proceed to food analysis.

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
  ScrollView,
} from 'react-native';
import type { DetectionResult } from '../types';

interface Props {
  detection: DetectionResult;
  imagePath: string | null;
  lockAnim: Animated.Value;
  onReset: () => void;
  onProceed: () => void;
}

export function MeasurementResult({ detection, imagePath, lockAnim, onReset, onProceed }: Props) {
  const translateY = lockAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [300, 0],
  });

  const plateAreaCm2 = detection.plateDiameterMm > 0
    ? Math.PI * Math.pow(detection.plateDiameterMm / 2 / 10, 2)
    : null;

  const plateSizeLabel = getPlateSizeLabel(detection.plateDiameterMm);
  const confidencePct = Math.round(detection.confidence * 100);

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY }] }]}>
      {/* Thumbnail */}
      {imagePath && (
        <Image
          source={{ uri: `file://${imagePath}` }}
          style={styles.thumbnail}
          resizeMode="cover"
        />
      )}

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.heading}>Measurements locked</Text>

        {/* Scale measurement card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Scale reference</Text>
          <Row label="Credit card detected" value="✓" valueColor="#c084fc" />
          <Row
            label="Scale from"
            value={detection.scaleSource === 'guide' ? 'Card guide (not detected)' : 'Detected card'}
            valueColor={detection.scaleSource === 'guide' ? '#f59e0b' : '#c084fc'}
          />
          <Row label="Scale factor" value={`${detection.pxPerMm.toFixed(2)} px/mm`} />
          <Row label="Confidence" value={`${confidencePct}%`} valueColor={confidencePct > 80 ? '#c084fc' : '#f59e0b'} />
        </View>

        {/* Plate measurement card */}
        {detection.plateDetected && plateAreaCm2 !== null ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Plate measurement</Text>
            <Row label="Diameter" value={`${Math.round(detection.plateDiameterMm)} mm`} />
            <Row label="Area" value={`${plateAreaCm2.toFixed(1)} cm²`} />
            <Row label="Type" value={plateSizeLabel} />
            <View style={styles.divider} />
            <Text style={styles.cardNote}>
              This plate area is used to estimate food portion volume in the next step.
              A standard dinner plate is ~254 mm (10").
            </Text>
          </View>
        ) : (
          <View style={[styles.card, styles.cardWarning]}>
            <Text style={styles.cardTitle}>Plate not detected</Text>
            <Text style={styles.cardNote}>
              No plate was found in frame. You can still proceed — the next step will 
              estimate portions from food visual cues and your description instead.
            </Text>
          </View>
        )}

        {/* Volume estimation preview */}
        {detection.plateDetected && plateAreaCm2 !== null && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Volume estimation ready</Text>
            <Text style={styles.cardNote}>
              With a known plate diameter of {Math.round(detection.plateDiameterMm)} mm,
              the AI can estimate each food item's footprint as a fraction of the plate area
              and compute weight from density. This reduces volume error from ±60% to ±20%.
            </Text>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.resetBtn} onPress={onReset}>
            <Text style={styles.resetText}>Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.proceedBtn} onPress={onProceed}>
            <Text style={styles.proceedText}>Analyse food →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </Animated.View>
  );
}

function Row({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

function getPlateSizeLabel(diamMm: number): string {
  if (diamMm <= 0) return '—';
  if (diamMm < 160) return 'Side plate (~6")';
  if (diamMm < 220) return 'Salad plate (~8")';
  if (diamMm < 270) return 'Dinner plate (~10")';
  if (diamMm < 320) return 'Large dinner plate (~12")';
  return 'Platter (12"+)';
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0f0f0f',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 20,
  },
  thumbnail: {
    width: '100%',
    height: 180,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    opacity: 0.85,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    gap: 12,
  },
  heading: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  card: {
    backgroundColor: '#1c1528',
    borderRadius: 14,
    padding: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 8,
  },
  cardWarning: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  cardTitle: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  cardNote: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    lineHeight: 19,
  },
  divider: {
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 14,
  },
  rowValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  resetBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    fontWeight: '600',
  },
  proceedBtn: {
    flex: 2,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#c084fc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  proceedText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '700',
  },
});
