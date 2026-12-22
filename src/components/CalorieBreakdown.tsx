// components/CalorieBreakdown.tsx
// Visual calorie breakdown showing per-item bars and totals.
// Updates live as the user edits food items.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { FoodItem, CookingBaseline } from '../types';

interface Totals {
  base: number;
  baselineAdd: number;
  total: number;
  min: number;
  max: number;
}

interface Props {
  foodItems: FoodItem[];
  baselines: CookingBaseline[];
  totals: Totals;
}

export function CalorieBreakdown({ foodItems, baselines, totals }: Props) {
  const maxCal = Math.max(
    ...foodItems.map(i => Math.round((i.caloriesPer100g / 100) * i.estimatedWeightG)),
    ...baselines.map(b => b.addedCalories),
    1
  );

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Calorie breakdown</Text>

      {/* Per-item bars */}
      {foodItems.map((item) => {
        const cal = Math.round((item.caloriesPer100g / 100) * item.estimatedWeightG);
        const barWidth = Math.min((cal / totals.total) * 100, 100);
        const color = cal > 400 ? '#f87171' : cal > 200 ? '#fbbf24' : '#c084fc';
        return (
          <View key={item.id} style={styles.barRow}>
            <Text style={styles.barLabel} numberOfLines={1}>{item.name}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${barWidth}%`, backgroundColor: color }]} />
            </View>
            <Text style={[styles.barCal, { color }]}>{cal}</Text>
          </View>
        );
      })}

      {/* Baseline rows */}
      {baselines.map((b, i) => {
        const barWidth = Math.min((b.addedCalories / totals.total) * 100, 100);
        return (
          <View key={i} style={styles.barRow}>
            <Text style={[styles.barLabel, styles.barLabelBaseline]} numberOfLines={1}>
              {b.method}
            </Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${barWidth}%`, backgroundColor: '#fbbf24', opacity: 0.5 }]} />
            </View>
            <Text style={[styles.barCal, { color: '#fbbf24' }]}>+{b.addedCalories}</Text>
          </View>
        );
      })}

      <View style={styles.totalDivider} />

      {/* Totals */}
      <View style={styles.totalRow}>
        <View style={styles.totalBlock}>
          <Text style={styles.totalNum}>{totals.base}</Text>
          <Text style={styles.totalSub}>food cal</Text>
        </View>
        {totals.baselineAdd > 0 && (
          <>
            <Text style={styles.totalPlus}>+</Text>
            <View style={styles.totalBlock}>
              <Text style={[styles.totalNum, { color: '#fbbf24' }]}>{totals.baselineAdd}</Text>
              <Text style={styles.totalSub}>cooking</Text>
            </View>
            <Text style={styles.totalPlus}>=</Text>
          </>
        )}
        <View style={[styles.totalBlock, styles.totalBlockMain]}>
          <Text style={[styles.totalNum, styles.totalNumMain]}>{totals.total}</Text>
          <Text style={styles.totalSub}>total cal</Text>
        </View>
      </View>

      {/* Uncertainty range */}
      <View style={styles.rangeRow}>
        <Text style={styles.rangeLabel}>Estimated range</Text>
        <Text style={styles.rangeValue}>{totals.min} – {totals.max} cal</Text>
      </View>
      <Text style={styles.rangeNote}>
        ±15% accounts for portion variance, cooking method variation, and hidden ingredients.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1c1528',
    borderRadius: 14,
    padding: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 10,
  },
  cardTitle: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    width: 100,
  },
  barLabelBaseline: {
    color: 'rgba(251,191,36,0.65)',
    fontStyle: 'italic',
  },
  barTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
    minWidth: 4,
  },
  barCal: {
    fontSize: 12,
    fontWeight: '700',
    width: 36,
    textAlign: 'right',
  },
  totalDivider: {
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 2,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  totalBlock: {
    alignItems: 'center',
  },
  totalBlockMain: {
    backgroundColor: 'rgba(192,132,252,0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(192,132,252,0.3)',
  },
  totalNum: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  totalNumMain: {
    color: '#c084fc',
    fontSize: 26,
  },
  totalSub: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 10,
    marginTop: 1,
  },
  totalPlus: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 18,
    fontWeight: '300',
  },
  rangeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rangeLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
  },
  rangeValue: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  rangeNote: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 11,
    lineHeight: 15,
  },
});
