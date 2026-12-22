// utils/logStorage.ts
// Persists meal log entries to AsyncStorage.
// Each entry is keyed by date + timestamp for easy daily grouping.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FinalResult } from '../FoodAnalysisScreen';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const MEAL_TYPES: { key: MealType; label: string; icon: string }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: '🍳' },
  { key: 'lunch', label: 'Lunch', icon: '🥗' },
  { key: 'dinner', label: 'Dinner', icon: '🍝' },
  { key: 'snack', label: 'Snacks', icon: '🍎' },
];

// Default meal by time of day; the user can change it before saving
export function guessMealType(d: Date = new Date()): MealType {
  const h = d.getHours();
  if (h >= 5 && h < 11) return 'breakfast';
  if (h >= 11 && h < 16) return 'lunch';
  if (h >= 17 && h < 22) return 'dinner';
  return 'snack';
}

// Older entries were saved before meal types existed
export function getMealType(entry: LogEntry): MealType {
  return entry.mealType ?? guessMealType(new Date(entry.timestamp));
}

export interface LogEntry {
  id: string;                  // unique: timestamp string
  timestamp: number;           // Unix ms
  dateKey: string;             // 'YYYY-MM-DD' — used for grouping
  imagePath: string;
  mealLabel: string;           // Auto-generated summary e.g. "Grilled chicken, rice"
  totalCalories: number;
  totalMin: number;
  totalMax: number;
  foodItems: Array<{
    name: string;
    estimatedWeightG: number;
    totalCalories: number;
  }>;
  baselines: Array<{
    method: string;
    addedCalories: number;
  }>;
  plateDetected: boolean;
  plateDiameterMm: number;
  mealType?: MealType;         // optional: entries saved before this existed
  source?: 'photo' | 'search';
}

export interface DayLog {
  dateKey: string;             // 'YYYY-MM-DD'
  displayDate: string;         // 'Today', 'Yesterday', 'Mon 7 Apr'
  entries: LogEntry[];
  totalCalories: number;
  totalMin: number;
  totalMax: number;
}

export const STORAGE_KEY = 'calorie_log_v1';
const MAX_ENTRIES = 500;       // cap to avoid bloat

// ─────────────────────────────────────────────
// Read / Write
// ─────────────────────────────────────────────

async function readAll(): Promise<LogEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LogEntry[];
  } catch {
    return [];
  }
}

async function writeAll(entries: LogEntry[]): Promise<void> {
  // Keep most recent MAX_ENTRIES, sorted newest first
  const sorted = [...entries].sort((a, b) => b.timestamp - a.timestamp);
  const trimmed = sorted.slice(0, MAX_ENTRIES);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}

// ─────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────

export async function saveLog(result: FinalResult, mealType: MealType): Promise<LogEntry> {
  const now = new Date();
  const dateKey = toDateKey(now);

  const mealLabel = result.foodItems
    .slice(0, 3)
    .map(i => i.name)
    .join(', ')
    .replace(/\b\w/g, c => c.toUpperCase()); // Title case

  const entry: LogEntry = {
    id: String(now.getTime()),
    timestamp: now.getTime(),
    dateKey,
    imagePath: result.imagePath,
    mealLabel: mealLabel || 'Unknown meal',
    totalCalories: result.totalCalories,
    totalMin: result.totalMin,
    totalMax: result.totalMax,
    foodItems: result.foodItems.map(i => ({
      name: i.name,
      estimatedWeightG: i.estimatedWeightG,
      totalCalories: i.totalCalories,
    })),
    baselines: result.baselines.map(b => ({
      method: b.method,
      addedCalories: b.addedCalories,
    })),
    plateDetected: result.detection.plateDetected,
    plateDiameterMm: result.detection.plateDiameterMm,
    mealType,
    source: 'photo',
  };

  const existing = await readAll();
  await writeAll([entry, ...existing]);
  return entry;
}

// Food picked from the database search — no photo, exact calories from the label
export async function saveFoodLog(
  food: { name: string; grams: number; calories: number },
  mealType: MealType
): Promise<LogEntry> {
  const now = new Date();
  const entry: LogEntry = {
    id: String(now.getTime()),
    timestamp: now.getTime(),
    dateKey: toDateKey(now),
    imagePath: '',
    mealLabel: food.name,
    totalCalories: food.calories,
    totalMin: food.calories,
    totalMax: food.calories,
    foodItems: [{ name: food.name, estimatedWeightG: food.grams, totalCalories: food.calories }],
    baselines: [],
    plateDetected: false,
    plateDiameterMm: 0,
    mealType,
    source: 'search',
  };
  const existing = await readAll();
  await writeAll([entry, ...existing]);
  return entry;
}

export async function deleteLog(id: string): Promise<void> {
  const existing = await readAll();
  await writeAll(existing.filter(e => e.id !== id));
}

export async function getAllLogs(): Promise<LogEntry[]> {
  return readAll();
}

// ─────────────────────────────────────────────
// Grouping helpers
// ─────────────────────────────────────────────

export function groupByDay(entries: LogEntry[]): DayLog[] {
  const map = new Map<string, LogEntry[]>();

  for (const entry of entries) {
    const existing = map.get(entry.dateKey) ?? [];
    map.set(entry.dateKey, [...existing, entry]);
  }

  const today = toDateKey(new Date());
  const yesterday = toDateKey(new Date(Date.now() - 86400000));

  return Array.from(map.entries())
    .map(([dateKey, dayEntries]) => {
      const total = dayEntries.reduce((s, e) => s + e.totalCalories, 0);
      const min = dayEntries.reduce((s, e) => s + e.totalMin, 0);
      const max = dayEntries.reduce((s, e) => s + e.totalMax, 0);
      return {
        dateKey,
        displayDate:
          dateKey === today
            ? 'Today'
            : dateKey === yesterday
            ? 'Yesterday'
            : formatDateKey(dateKey),
        entries: dayEntries.sort((a, b) => b.timestamp - a.timestamp),
        totalCalories: total,
        totalMin: min,
        totalMax: max,
      };
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}

// Returns last 7 days of daily totals (oldest → newest), 0 if no data
export function getWeeklyTotals(entries: LogEntry[]): { dateKey: string; calories: number }[] {
  const result: { dateKey: string; calories: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = toDateKey(d);
    const dayEntries = entries.filter(e => e.dateKey === key);
    result.push({
      dateKey: key,
      calories: dayEntries.reduce((s, e) => s + e.totalCalories, 0),
    });
  }
  return result;
}

// ─────────────────────────────────────────────
// Date utils
// ─────────────────────────────────────────────

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
}
