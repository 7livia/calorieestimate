// screens/HomeScreen.tsx
// Home tab:
//   - Daily calorie ring (goal from the Profile tab)
//   - Today's meals: Breakfast · Lunch · Dinner · Snacks
//     each with its entries, a calorie total and a + button
//   - "+" opens a sheet: Choose food manually, or Camera
// Long-press an entry to delete it. Reloads every time the tab is opened.

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { DailyRing } from '../components/DailyRing';
import { AddFoodSheet } from '../components/AddFoodSheet';
import {
  getAllLogs,
  deleteLog,
  getMealType,
  toDateKey,
  MEAL_TYPES,
} from '../utils/logStorage';
import type { LogEntry, MealType } from '../utils/logStorage';
import { loadProfile, calcDailyGoal } from '../utils/profile';
import type { Profile } from '../utils/profile';
import type { TabNavigationProp } from '../navigation/types';
import { colors, radius } from '../theme';

export default function HomeScreen() {
  const navigation = useNavigation<TabNavigationProp<'Home'>>();
  const [today, setToday] = useState<LogEntry[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Add-food sheet: open + which meal it's for (null = main + button)
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMeal, setSheetMeal] = useState<MealType | null>(null);

  const load = useCallback(async () => {
    const [all, p] = await Promise.all([getAllLogs(), loadProfile()]);
    const key = toDateKey(new Date());
    setToday(all.filter(e => e.dateKey === key));
    setProfile(p);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const goal = calcDailyGoal(profile);
  const consumed = today.reduce((s, e) => s + e.totalCalories, 0);
  const min = today.reduce((s, e) => s + e.totalMin, 0);
  const max = today.reduce((s, e) => s + e.totalMax, 0);
  const remaining = goal - consumed;

  const openSheet = (meal: MealType | null) => {
    setSheetMeal(meal);
    setSheetOpen(true);
  };
  const chooseManual = () => {
    setSheetOpen(false);
    navigation.navigate('FoodSearch', { mealType: sheetMeal ?? undefined });
  };
  const chooseBarcode = () => {
    setSheetOpen(false);
    navigation.navigate('BarcodeScan', { mealType: sheetMeal ?? undefined });
  };
  const chooseCamera = () => {
    setSheetOpen(false);
    navigation.navigate('Camera', { mealType: sheetMeal ?? undefined });
  };

  const handleDelete = (entry: LogEntry) => {
    Alert.alert('Delete meal?', entry.mealLabel, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteLog(entry.id);
          load();
        },
      },
    ]);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            tintColor={colors.textFaint}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
            <Text style={styles.title}>Today</Text>
          </View>
        </View>

        {/* Ring */}
        <View style={styles.ringCard}>
          <DailyRing consumed={consumed} goal={goal} min={min} max={max} />
          <Text style={[styles.remaining, remaining < 0 && { color: colors.danger }]}>
            {remaining >= 0
              ? `${remaining.toLocaleString()} kcal left`
              : `${Math.abs(remaining).toLocaleString()} kcal over`}
          </Text>
          {!profile && (
            <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
              <Text style={styles.profileHint}>
                Using a default 2,000 kcal goal · Set up your profile →
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Today's meals */}
        <Text style={styles.sectionTitle}>Today's meals</Text>

        {MEAL_TYPES.map(meal => {
          const entries = today
            .filter(e => getMealType(e) === meal.key)
            .sort((a, b) => a.timestamp - b.timestamp);
          const total = entries.reduce((s, e) => s + e.totalCalories, 0);

          return (
            <View key={meal.key} style={styles.mealCard}>
              <View style={styles.mealHeader}>
                <Text style={styles.mealIcon}>{meal.icon}</Text>
                <Text style={styles.mealName}>{meal.label}</Text>
                <Text style={[styles.mealTotal, total > 0 && { color: colors.pink }]}>
                  {total > 0 ? `${total.toLocaleString()} kcal` : '—'}
                </Text>
                <TouchableOpacity
                  style={styles.plusSmall}
                  onPress={() => openSheet(meal.key)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.plusSmallText}>+</Text>
                </TouchableOpacity>
              </View>

              {entries.map(entry => (
                <TouchableOpacity
                  key={entry.id}
                  style={styles.entryRow}
                  onLongPress={() => handleDelete(entry)}
                  delayLongPress={350}
                  activeOpacity={0.7}
                >
                  <Text style={styles.entryDot}>{entry.source === 'search' ? '🔍' : '📷'}</Text>
                  <Text style={styles.entryName} numberOfLines={1}>{entry.mealLabel}</Text>
                  <Text style={styles.entryCal}>{entry.totalCalories}</Text>
                </TouchableOpacity>
              ))}

            </View>
          );
        })}

        {today.length > 0 && (
          <Text style={styles.footnote}>Long-press a meal to delete it</Text>
        )}
        {/* Room so the floating + doesn't cover the last card */}
        <View style={{ height: 70 }} />
      </ScrollView>

      {/* Floating + (meal guessed from the time of day) */}
      <TouchableOpacity style={styles.fab} onPress={() => openSheet(null)} activeOpacity={0.85}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <AddFoodSheet
        visible={sheetOpen}
        mealType={sheetMeal}
        onManual={chooseManual}
        onBarcode={chooseBarcode}
        onCamera={chooseCamera}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 16, paddingTop: 56, paddingBottom: 24, gap: 14 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: {
    color: colors.textFaint,
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },

  ringCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 20,
    alignItems: 'center',
    gap: 10,
  },
  remaining: { color: colors.purple, fontSize: 15, fontWeight: '700' },
  profileHint: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },

  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 4 },

  mealCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    gap: 8,
  },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mealIcon: { fontSize: 20 },
  mealName: { color: colors.text, fontSize: 16, fontWeight: '700', flex: 1 },
  mealTotal: { color: colors.textFaint, fontSize: 14, fontWeight: '700' },

  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.cardBorder,
  },
  entryDot: { fontSize: 12 },
  entryName: { color: 'rgba(255,255,255,0.8)', fontSize: 14, flex: 1 },
  entryCal: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },

  plusSmall: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  plusSmallText: { color: colors.purple, fontSize: 20, fontWeight: '700', lineHeight: 22 },

  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.pink,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.pink,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#000', fontSize: 32, fontWeight: '600', lineHeight: 34 },

  footnote: { color: colors.textFaint, fontSize: 12, textAlign: 'center' },
});
