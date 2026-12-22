// components/LogEntryRow.tsx
// A single meal log entry. Swipe left to reveal delete button.
// Shows thumbnail, meal label, time, calorie total + range bar.

import React, { useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import type { LogEntry } from '../utils/logStorage';

const { width: SCREEN_W } = Dimensions.get('window');
const DELETE_THRESHOLD = -80;
const DELETE_BTN_WIDTH = 72;

interface Props {
  entry: LogEntry;
  onDelete: (id: string) => void;
  onPress: (entry: LogEntry) => void;
}

export function LogEntryRow({ entry, onDelete, onPress }: Props) {
  const translateX = useRef(new Animated.Value(0)).current;
  const deleteOpacity = translateX.interpolate({
    inputRange: [DELETE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        const x = Math.max(DELETE_THRESHOLD * 1.2, Math.min(0, g.dx));
        translateX.setValue(x);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < DELETE_THRESHOLD / 2) {
          // Snap open
          Animated.spring(translateX, {
            toValue: DELETE_THRESHOLD,
            useNativeDriver: true,
            tension: 80,
            friction: 8,
          }).start();
        } else {
          // Snap closed
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 8,
          }).start();
        }
      },
    })
  ).current;

  const handleDelete = useCallback(() => {
    Animated.timing(translateX, {
      toValue: -SCREEN_W,
      duration: 200,
      useNativeDriver: true,
    }).start(() => onDelete(entry.id));
  }, []);

  const timeLabel = formatTime(entry.timestamp);
  const calorieColor =
    entry.totalCalories > 800
      ? '#f87171'
      : entry.totalCalories > 500
      ? '#fbbf24'
      : '#c084fc';

  return (
    <View style={styles.wrapper}>
      {/* Delete button (revealed by swipe) */}
      <Animated.View style={[styles.deleteBtn, { opacity: deleteOpacity }]}>
        <TouchableOpacity style={styles.deleteBtnInner} onPress={handleDelete}>
          <Text style={styles.deleteBtnIcon}>🗑</Text>
          <Text style={styles.deleteBtnText}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Main row */}
      <Animated.View
        style={[styles.row, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={styles.rowInner}
          onPress={() => onPress(entry)}
          activeOpacity={0.75}
        >
          {/* Thumbnail */}
          <View style={styles.thumbContainer}>
            {entry.imagePath ? (
              <Image
                source={{ uri: `file://${entry.imagePath}` }}
                style={styles.thumb}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.thumbPlaceholder}>
                <Text style={styles.thumbPlaceholderIcon}>🍽</Text>
              </View>
            )}
          </View>

          {/* Info */}
          <View style={styles.info}>
            <Text style={styles.mealLabel} numberOfLines={1}>{entry.mealLabel}</Text>
            <Text style={styles.mealMeta} numberOfLines={1}>
              {entry.foodItems.length} item{entry.foodItems.length !== 1 ? 's' : ''}
              {entry.plateDetected ? ` · ⌀${Math.round(entry.plateDiameterMm)}mm` : ''}
            </Text>
            {/* Range bar */}
            <View style={styles.rangeBar}>
              <View
                style={[
                  styles.rangeFill,
                  {
                    // Show uncertainty width proportionally (±15% default)
                    marginLeft: `${((entry.totalMin / entry.totalMax) * 60)}%`,
                    width: `${((entry.totalMax - entry.totalMin) / entry.totalMax) * 40}%`,
                    backgroundColor: calorieColor,
                    opacity: 0.4,
                  },
                ]}
              />
              {/* Center marker */}
              <View style={[styles.rangeMark, { left: `${(entry.totalCalories / entry.totalMax) * 100}%` }]} />
            </View>
            <Text style={styles.rangeLabel}>
              {entry.totalMin}–{entry.totalMax} cal range
            </Text>
          </View>

          {/* Calorie total + time */}
          <View style={styles.right}>
            <Text style={[styles.calTotal, { color: calorieColor }]}>
              {entry.totalCalories.toLocaleString()}
            </Text>
            <Text style={styles.calUnit}>cal</Text>
            <Text style={styles.timeLabel}>{timeLabel}</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

function formatTime(timestamp: number): string {
  const d = new Date(timestamp);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'pm' : 'am';
  return `${h % 12 || 12}:${m}${ampm}`;
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: '#1c1528',
    marginBottom: 0,
  },
  deleteBtn: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: DELETE_BTN_WIDTH,
    zIndex: 0,
  },
  deleteBtnInner: {
    flex: 1,
    backgroundColor: '#7f1d1d',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  deleteBtnIcon: {
    fontSize: 18,
  },
  deleteBtnText: {
    color: '#fca5a5',
    fontSize: 11,
    fontWeight: '700',
  },
  row: {
    zIndex: 1,
    backgroundColor: '#1c1528',
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  thumbContainer: {
    width: 56,
    height: 56,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  thumbPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  thumbPlaceholderIcon: {
    fontSize: 24,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  mealLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  mealMeta: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 11,
  },
  rangeBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 2,
    overflow: 'visible',
    position: 'relative',
    marginTop: 4,
  },
  rangeFill: {
    position: 'absolute',
    top: 0,
    height: '100%',
    borderRadius: 2,
    minWidth: 8,
  },
  rangeMark: {
    position: 'absolute',
    top: -2,
    width: 2,
    height: 8,
    borderRadius: 1,
    backgroundColor: '#fff',
    marginLeft: -1,
  },
  rangeLabel: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 10,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
  },
  calTotal: {
    fontSize: 20,
    fontWeight: '800',
  },
  calUnit: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 10,
    marginTop: -4,
  },
  timeLabel: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 11,
    marginTop: 4,
  },
});
