// utils/profile.ts
// User profile (stats + goal) stored in AsyncStorage, plus the maths for
// BMI, daily calorie target, progress and estimated time to goal weight.
//
// Formulas:
//  - BMR: Katch-McArdle when body fat % is given (uses lean mass),
//         otherwise Mifflin-St Jeor.
//  - TDEE = BMR × activity factor.
//  - Daily target: lose → TDEE − 500, gain → TDEE + 300, maintain → TDEE.
//  - Time to goal: ~7700 kcal per kg of body weight.

import AsyncStorage from '@react-native-async-storage/async-storage';

export type Sex = 'female' | 'male';
export type Goal = 'lose' | 'maintain' | 'gain';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

export interface Profile {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;         // current weight
  bodyFatPct?: number;      // optional
  goal: Goal;
  startWeightKg: number;
  goalWeightKg: number;
  activity: Activity;
}

export const ACTIVITY_OPTIONS: { key: Activity; label: string; factor: number }[] = [
  { key: 'sedentary', label: 'Sedentary', factor: 1.2 },
  { key: 'light', label: 'Light', factor: 1.375 },
  { key: 'moderate', label: 'Moderate', factor: 1.55 },
  { key: 'active', label: 'Active', factor: 1.725 },
  { key: 'very_active', label: 'Very active', factor: 1.9 },
];

export const STORAGE_KEY = 'user_profile_v1';
export const DEFAULT_DAILY_GOAL = 2000; // used until a profile is filled in

const DEFICIT_LOSE = 500;
const SURPLUS_GAIN = 300;
const KCAL_PER_KG = 7700;

export async function loadProfile(): Promise<Profile | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export async function saveProfile(p: Profile): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

// ─── Calculations ────────────────────────────────────────────

export function calcBmi(p: Pick<Profile, 'weightKg' | 'heightCm'>): number {
  const m = p.heightCm / 100;
  return m > 0 ? p.weightKg / (m * m) : 0;
}

export function bmiCategory(bmi: number): { label: string; color: string } {
  if (bmi <= 0) return { label: '—', color: 'rgba(255,255,255,0.5)' };
  if (bmi < 18.5) return { label: 'Underweight', color: '#60a5fa' };
  if (bmi < 25) return { label: 'Healthy', color: '#c084fc' };
  if (bmi < 30) return { label: 'Overweight', color: '#fbbf24' };
  return { label: 'Obese', color: '#f87171' };
}

export function calcBmr(p: Profile): number {
  if (p.bodyFatPct && p.bodyFatPct > 0 && p.bodyFatPct < 70) {
    const leanKg = p.weightKg * (1 - p.bodyFatPct / 100);
    return 370 + 21.6 * leanKg;
  }
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === 'male' ? base + 5 : base - 161;
}

export function calcTdee(p: Profile): number {
  const factor = ACTIVITY_OPTIONS.find(a => a.key === p.activity)?.factor ?? 1.2;
  return calcBmr(p) * factor;
}

export function calcDailyGoal(p: Profile | null): number {
  if (!p) return DEFAULT_DAILY_GOAL;
  const tdee = calcTdee(p);
  const target =
    p.goal === 'lose' ? tdee - DEFICIT_LOSE :
    p.goal === 'gain' ? tdee + SURPLUS_GAIN :
    tdee;
  // Never suggest an unsafe target
  const floor = p.sex === 'male' ? 1500 : 1200;
  return Math.round(Math.max(target, floor) / 10) * 10;
}

/** 0–1 progress from starting weight to goal weight. */
export function calcProgress(p: Profile): number {
  const total = p.goalWeightKg - p.startWeightKg;
  if (total === 0) return 1;
  const done = p.weightKg - p.startWeightKg;
  return Math.min(Math.max(done / total, 0), 1);
}

/**
 * Estimated weeks to goal at the daily target's deficit/surplus.
 * Returns null for maintain, or when the goal direction doesn't match.
 */
export function calcWeeksToGoal(p: Profile): number | null {
  const remaining = p.goalWeightKg - p.weightKg;
  if (p.goal === 'maintain' || Math.abs(remaining) < 0.1) return p.goal === 'maintain' ? null : 0;
  if (p.goal === 'lose' && remaining > 0) return null;
  if (p.goal === 'gain' && remaining < 0) return null;

  // Actual daily delta after the safety floor is applied
  const dailyDelta = Math.abs(calcDailyGoal(p) - calcTdee(p));
  if (dailyDelta < 50) return null;
  const kgPerWeek = (dailyDelta * 7) / KCAL_PER_KG;
  return Math.abs(remaining) / kgPerWeek;
}
