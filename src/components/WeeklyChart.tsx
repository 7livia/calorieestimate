// components/WeeklyChart.tsx
// 7-day calorie sparkline bar chart.
// Shows daily totals vs goal, highlights today.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface DayBar {
  dateKey: string;
  calories: number;
}

interface Props {
  data: DayBar[];       // 7 items, oldest → newest
  dailyGoal: number;
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function WeeklyChart({ data, dailyGoal }: Props) {
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const maxCal = Math.max(...data.map(d => d.calories), dailyGoal, 1);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>7-day history</Text>
        <Text style={styles.goalLabel}>Goal: {dailyGoal.toLocaleString()} cal</Text>
      </View>

      {/* Goal line indicator */}
      <View style={styles.chartArea}>
        {/* Goal dashed line */}
        <View
          style={[
            styles.goalLine,
            { bottom: `${(dailyGoal / maxCal) * 100}%` },
          ]}
        />

        {/* Bars */}
        <View style={styles.barsRow}>
          {data.map((day, i) => {
            const isToday = day.dateKey === todayKey;
            const heightPct = day.calories > 0 ? (day.calories / maxCal) * 100 : 0;
            const overGoal = day.calories > dailyGoal && day.calories > 0;
            const underGoal = day.calories > 0 && day.calories <= dailyGoal;
            const empty = day.calories === 0;

            const barColor = overGoal
              ? '#f87171'
              : underGoal
              ? '#c084fc'
              : 'rgba(255,255,255,0.1)';

            // Day of week label from dateKey
            const [y, m, d] = day.dateKey.split('-').map(Number);
            const dow = new Date(y, m - 1, d).getDay();
            const dayLabel = DAY_LABELS[dow];

            return (
              <View key={day.dateKey} style={styles.barCol}>
                {/* Cal label on top of bar (only if has data) */}
                {!empty && (
                  <Text style={[styles.barCalLabel, isToday && styles.barCalLabelToday]}>
                    {day.calories >= 1000
                      ? `${(day.calories / 1000).toFixed(1)}k`
                      : day.calories}
                  </Text>
                )}

                {/* Bar track */}
                <View style={styles.barTrack}>
                  {!empty && (
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${heightPct}%`,
                          backgroundColor: barColor,
                          opacity: isToday ? 1 : 0.65,
                        },
                        isToday && styles.barFillToday,
                      ]}
                    />
                  )}
                  {empty && (
                    <View style={styles.barEmpty} />
                  )}
                </View>

                {/* Day label */}
                <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>
                  {dayLabel}
                </Text>
                {isToday && <View style={styles.todayDot} />}
              </View>
            );
          })}
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#c084fc' }]} />
          <Text style={styles.legendText}>Under goal</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#f87171' }]} />
          <Text style={styles.legendText}>Over goal</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDash]} />
          <Text style={styles.legendText}>Goal line</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1c1528',
    borderRadius: 16,
    padding: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  goalLabel: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 11,
  },
  chartArea: {
    height: 100,
    position: 'relative',
  },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    borderStyle: 'dashed',
    zIndex: 1,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: '100%',
    gap: 6,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  barCalLabel: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 9,
    fontWeight: '600',
  },
  barCalLabelToday: {
    color: '#fff',
  },
  barTrack: {
    width: '100%',
    flex: 1,
    justifyContent: 'flex-end',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 4,
    minHeight: 3,
  },
  barFillToday: {
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  barEmpty: {
    width: '100%',
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 2,
  },
  dayLabel: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 10,
    fontWeight: '500',
  },
  dayLabelToday: {
    color: '#fff',
    fontWeight: '700',
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#c084fc',
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendDash: {
    width: 12,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  legendText: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 10,
  },
});
