// HistoryScreen.tsx
// History tab. Shows:
//   - 7-day weekly bar chart
//   - Full meal log grouped by day
//   - Swipe-to-delete on entries
// Today's ring + meals live on the Home tab. Reloads every time the tab is opened.

import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Alert,
} from 'react-native';
import {
  getAllLogs,
  deleteLog,
  groupByDay,
  getWeeklyTotals,
} from './utils/logStorage';
import type { DayLog, LogEntry } from './utils/logStorage';
import { WeeklyChart } from './components/WeeklyChart';
import { LogEntryRow } from './components/LogEntryRow';
import { loadProfile, calcDailyGoal, DEFAULT_DAILY_GOAL } from './utils/profile';

interface Props {
  onEntryPress: (entry: LogEntry) => void;
}

export default function HistoryScreen({ onEntryPress }: Props) {
  // Daily goal comes from the Profile tab
  const [DAILY_GOAL, setDailyGoal] = useState(DEFAULT_DAILY_GOAL);
  const [days, setDays] = useState<DayLog[]>([]);
  const [weeklyData, setWeeklyData] = useState<{ dateKey: string; calories: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ─── Load logs ───────────────────────────────────────────
  const loadLogs = useCallback(async () => {
    const [all, profile] = await Promise.all([getAllLogs(), loadProfile()]);
    setDailyGoal(calcDailyGoal(profile));
    setDays(groupByDay(all));
    setWeeklyData(getWeeklyTotals(all));
    setLoading(false);
    setRefreshing(false);
  }, []);

  // Reload whenever the tab comes into view (new meals, profile changes)
  useFocusEffect(
    useCallback(() => {
      loadLogs();
    }, [loadLogs])
  );

  // ─── Delete entry ─────────────────────────────────────────
  const handleDelete = useCallback((id: string) => {
    Alert.alert('Delete meal?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteLog(id);
          await loadLogs();
        },
      },
    ]);
  }, []);

  // ─── Refresh ──────────────────────────────────────────────
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadLogs();
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="rgba(255,255,255,0.3)"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerEyebrow}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
            <Text style={styles.headerTitle}>History</Text>
          </View>
        </View>

        {/* Weekly chart */}
        {weeklyData.some(d => d.calories > 0) && (
          <WeeklyChart data={weeklyData} dailyGoal={DAILY_GOAL} />
        )}

        {/* Meal history */}
        {days.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>📷</Text>
            <Text style={styles.emptyStateTitle}>No meals logged yet</Text>
            <Text style={styles.emptyStateSub}>
              Snap a photo of your food to get started.{'\n'}
              Place a credit card next to your plate for best accuracy.
            </Text>
          </View>
        )}

        {days.map(day => (
          <View key={day.dateKey} style={styles.daySection}>
            {/* Day header */}
            <View style={styles.dayHeader}>
              <Text style={styles.dayHeaderDate}>{day.displayDate}</Text>
              <View style={styles.dayHeaderRight}>
                <Text style={[
                  styles.dayHeaderTotal,
                  day.totalCalories > DAILY_GOAL ? { color: '#f87171' } : { color: '#c084fc' },
                ]}>
                  {day.totalCalories.toLocaleString()} cal
                </Text>
                {day.totalCalories > DAILY_GOAL && (
                  <Text style={styles.dayHeaderOver}>
                    +{(day.totalCalories - DAILY_GOAL).toLocaleString()} over
                  </Text>
                )}
                {day.totalCalories <= DAILY_GOAL && day.totalCalories > 0 && (
                  <Text style={styles.dayHeaderUnder}>
                    {(DAILY_GOAL - day.totalCalories).toLocaleString()} under goal
                  </Text>
                )}
              </View>
            </View>

            {/* Goal progress bar for this day */}
            <View style={styles.dayProgressBar}>
              <View
                style={[
                  styles.dayProgressFill,
                  {
                    width: `${Math.min((day.totalCalories / DAILY_GOAL) * 100, 100)}%`,
                    backgroundColor:
                      day.totalCalories > DAILY_GOAL ? '#f87171' : '#c084fc',
                  },
                ]}
              />
            </View>

            {/* Entries */}
            <View style={styles.entriesStack}>
              {day.entries.map(entry => (
                <LogEntryRow
                  key={entry.id}
                  entry={entry}
                  onDelete={handleDelete}
                  onPress={onEntryPress}
                />
              ))}
            </View>
          </View>
        ))}

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0f0b16',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 60,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  headerEyebrow: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  settingsBtnText: {
    fontSize: 16,
  },
  ringCard: {
    backgroundColor: '#1c1528',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  todayMeals: {
    width: '100%',
    gap: 8,
  },
  todayMealsLabel: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  todayMealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayMealDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  todayMealName: {
    flex: 1,
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
  },
  todayMealCal: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyToday: {
    alignItems: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  emptyTodayText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyTodaySub: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 12,
  },
  daySection: {
    gap: 10,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  dayHeaderDate: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  dayHeaderRight: {
    alignItems: 'flex-end',
    gap: 1,
  },
  dayHeaderTotal: {
    fontSize: 15,
    fontWeight: '800',
  },
  dayHeaderOver: {
    color: 'rgba(248,113,113,0.6)',
    fontSize: 11,
  },
  dayHeaderUnder: {
    color: 'rgba(192,132,252,0.5)',
    fontSize: 11,
  },
  dayProgressBar: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  dayProgressFill: {
    height: '100%',
    borderRadius: 2,
    minWidth: 4,
  },
  entriesStack: {
    gap: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  emptyStateIcon: {
    fontSize: 40,
  },
  emptyStateTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  emptyStateSub: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 10,
  },
  fabInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#c084fc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: {
    color: '#000',
    fontSize: 28,
    fontWeight: '300',
    lineHeight: 32,
  },
});
