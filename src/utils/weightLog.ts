// utils/weightLog.ts
// Weight entries over time (one per day; logging again the same day replaces it).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { toDateKey } from './logStorage';

export interface WeightEntry {
  dateKey: string;   // 'YYYY-MM-DD'
  timestamp: number; // Unix ms
  kg: number;
}

export const STORAGE_KEY = 'weight_log_v1';

/** All entries, oldest → newest. */
export async function getWeights(): Promise<WeightEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as WeightEntry[]) : [];
    return list.sort((a, b) => a.timestamp - b.timestamp);
  } catch {
    return [];
  }
}

export async function logWeight(kg: number, date: Date = new Date()): Promise<WeightEntry[]> {
  const dateKey = toDateKey(date);
  const list = (await getWeights()).filter(e => e.dateKey !== dateKey);
  list.push({ dateKey, timestamp: date.getTime(), kg: Math.round(kg * 10) / 10 });
  list.sort((a, b) => a.timestamp - b.timestamp);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return list;
}

export async function deleteWeight(dateKey: string): Promise<WeightEntry[]> {
  const list = (await getWeights()).filter(e => e.dateKey !== dateKey);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return list;
}

/** Change over the last `days` days (latest minus the entry closest to that point). */
export function changeOver(list: WeightEntry[], days: number): number | null {
  if (list.length < 2) return null;
  const latest = list[list.length - 1];
  const cutoff = latest.timestamp - days * 86400000;
  // Earliest entry within the window, or the last one before it
  let base: WeightEntry | null = null;
  for (const e of list) {
    if (e.timestamp <= cutoff) base = e;
    else { if (!base) base = e; break; }
  }
  if (!base || base === latest) return null;
  return Math.round((latest.kg - base.kg) * 10) / 10;
}
