// dev/demoData.ts
// Dev-only: fills the app with ~4 weeks of realistic use (meals, weight log,
// profile) for screenshots and demos, or wipes everything.
// Deterministic (seeded), so the same data appears every time it's loaded.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEY as LOG_KEY, toDateKey } from '../utils/logStorage';
import type { LogEntry, MealType } from '../utils/logStorage';
import { STORAGE_KEY as PROFILE_KEY } from '../utils/profile';
import type { Profile } from '../utils/profile';
import { STORAGE_KEY as WEIGHT_KEY } from '../utils/weightLog';
import type { WeightEntry } from '../utils/weightLog';

const DAY = 86400000;

// Small seeded PRNG (mulberry32) so demo data is stable
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Item = [name: string, grams: number, kcal: number];
interface Meal { items: Item[]; source: 'photo' | 'search'; method?: string; added?: number }

const MEALS: Record<MealType, Meal[]> = {
  breakfast: [
    { items: [['Greek yogurt', 170, 100], ['Granola', 40, 180], ['Blueberries', 60, 35]], source: 'photo' },
    { items: [['Oatmeal', 250, 170], ['Banana', 110, 100], ['Peanut butter', 16, 95]], source: 'photo' },
    { items: [['Scrambled eggs', 120, 190], ['Sourdough toast', 50, 130], ['Avocado', 50, 80]], source: 'photo', method: 'pan seared', added: 60 },
    { items: [['Overnight oats (Alpro)', 200, 290]], source: 'search' },
    { items: [['Cappuccino', 240, 120], ['Croissant', 60, 250]], source: 'photo' },
    { items: [['Protein shake (Myprotein)', 330, 210]], source: 'search' },
  ],
  lunch: [
    { items: [['Grilled chicken', 140, 230], ['Quinoa', 150, 180], ['Mixed salad', 120, 40]], source: 'photo', method: 'grilled', added: 60 },
    { items: [['Chicken wrap', 220, 420], ['Side salad', 80, 30]], source: 'photo' },
    { items: [['Tuna sandwich', 200, 390]], source: 'photo' },
    { items: [['Lentil soup', 350, 230], ['Bread roll', 60, 160]], source: 'photo' },
    { items: [['Poke bowl: salmon, rice, edamame', 380, 560]], source: 'photo' },
    { items: [['Pasta salad (Barilla)', 250, 410]], source: 'search' },
    { items: [['Byrek me spinaq', 180, 450]], source: 'photo' },
  ],
  dinner: [
    { items: [['Salmon fillet', 150, 310], ['White rice', 160, 210], ['Broccoli', 100, 35]], source: 'photo', method: 'pan seared', added: 120 },
    { items: [['Spaghetti bolognese', 350, 560]], source: 'photo', method: 'pasta', added: 80 },
    { items: [['Chicken stir fry', 300, 380], ['Jasmine rice', 150, 200]], source: 'photo', method: 'stir fry', added: 240 },
    { items: [['Margherita pizza (2 slices)', 220, 540]], source: 'photo' },
    { items: [['Beef tacos', 260, 520]], source: 'photo' },
    { items: [['Tavë kosi', 300, 480], ['Side salad', 80, 30]], source: 'photo' },
    { items: [['Chicken curry', 300, 420], ['Basmati rice', 150, 195]], source: 'photo', method: 'curry', added: 120 },
    { items: [['Grilled sea bass', 180, 220], ['Roast potatoes', 180, 240]], source: 'photo', method: 'grilled', added: 60 },
  ],
  snack: [
    { items: [['Apple', 180, 95]], source: 'search' },
    { items: [['Almonds', 30, 175]], source: 'search' },
    { items: [['Dark chocolate 70% (Lindt)', 25, 140]], source: 'search' },
    { items: [['Protein bar (Barebells)', 55, 200]], source: 'search' },
    { items: [['Hummus & carrots', 120, 150]], source: 'photo' },
    { items: [['Ice cream (Magnum)', 79, 250]], source: 'search' },
    { items: [['Rice cakes', 20, 75]], source: 'search' },
  ],
};

const MEAL_HOURS: Record<MealType, [number, number]> = {
  breakfast: [7.5, 9.5],
  lunch: [12.5, 14],
  dinner: [19, 20.5],
  snack: [16, 17], // also late-evening sometimes
};

function makeEntry(meal: Meal, mealType: MealType, ts: number, r: () => number): LogEntry {
  // Small portion variation so days don't repeat exactly
  const k = 0.85 + r() * 0.3;
  const foodItems = meal.items.map(([name, g, kcal]) => ({
    name,
    estimatedWeightG: Math.round(g * k),
    totalCalories: Math.round(kcal * k),
  }));
  const baselines = meal.method && meal.added ? [{ method: meal.method, addedCalories: meal.added }] : [];
  const total = foodItems.reduce((s, i) => s + i.totalCalories, 0) + baselines.reduce((s, b) => s + b.addedCalories, 0);
  const isPhoto = meal.source === 'photo';
  const d = new Date(ts);
  return {
    id: `demo_${ts}_${mealType}`,
    timestamp: ts,
    dateKey: toDateKey(d),
    imagePath: '',
    mealLabel: foodItems.slice(0, 3).map(i => i.name).join(', '),
    totalCalories: total,
    totalMin: isPhoto ? Math.round(total * 0.85) : total,
    totalMax: isPhoto ? Math.round(total * 1.15) : total,
    foodItems,
    baselines,
    plateDetected: isPhoto && r() > 0.25,
    plateDiameterMm: isPhoto ? 240 + Math.round(r() * 40) : 0,
    mealType,
    source: meal.source,
  };
}

export async function loadDemoData(): Promise<void> {
  const r = rng(20261214);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const nowHour = now.getHours() + now.getMinutes() / 60;

  // ── Meals: 27 past days + today up to the current time ──
  const entries: LogEntry[] = [];
  for (let day = 27; day >= 0; day--) {
    const dayStart = todayStart - day * DAY;
    const weekday = new Date(dayStart).getDay();
    const weekend = weekday === 0 || weekday === 6;
    const at = (h: [number, number]) => dayStart + (h[0] + r() * (h[1] - h[0])) * 3600000;

    const plan: MealType[] = [];
    if (r() > (weekend ? 0.3 : 0.08)) plan.push('breakfast');   // weekends skip breakfast more
    if (r() > 0.05) plan.push('lunch');
    plan.push('dinner');
    const snacks = weekend ? 1 + Math.floor(r() * 2) : Math.floor(r() * 2.2);
    for (let i = 0; i < snacks; i++) plan.push('snack');

    plan.forEach((mealType, i) => {
      let hours = MEAL_HOURS[mealType];
      if (mealType === 'snack' && i > 0 && plan[i - 1] === 'snack') hours = [21, 22.5];
      const ts = at(hours);
      if (day === 0 && (ts - dayStart) / 3600000 > nowHour) return; // nothing in the future
      const options = MEALS[mealType];
      // Weekends lean toward the heavier options
      const pick = weekend && mealType === 'dinner' ? options[3 + Math.floor(r() * 2)] : options[Math.floor(r() * options.length)];
      entries.push(makeEntry(pick, mealType, ts, r));
    });
  }

  // ── Weight: ~5 weeks, trending down with realistic bumps ──
  const weights: WeightEntry[] = [];
  const START = 72.4;
  for (let day = 35; day >= 0; day--) {
    if (day !== 0 && day !== 35 && r() < 0.45) continue; // not every day
    const ts = todayStart - day * DAY + 7.25 * 3600000;
    const weekday = new Date(ts).getDay();
    const trend = START - (35 - day) * 0.075;              // ≈ −0.5 kg/week
    const weekendBump = weekday === 1 ? 0.5 : weekday === 2 ? 0.25 : 0; // Monday after the weekend
    const plateau = day <= 17 && day >= 11 ? 0.45 : 0;     // a stubborn week mid-way
    const noise = (r() - 0.5) * 0.6;
    weights.push({
      dateKey: toDateKey(new Date(ts)),
      timestamp: ts,
      kg: Math.round((trend + weekendBump + plateau + noise) * 10) / 10,
    });
  }
  weights[0].kg = START;

  const latest = weights[weights.length - 1].kg;
  const profile: Profile = {
    sex: 'female',
    age: 24,
    heightCm: 165,
    weightKg: latest,
    bodyFatPct: 28,
    goal: 'lose',
    startWeightKg: START,
    goalWeightKg: 63,
    activity: 'light',
  };

  await AsyncStorage.multiSet([
    [LOG_KEY, JSON.stringify(entries.sort((a, b) => b.timestamp - a.timestamp))],
    [WEIGHT_KEY, JSON.stringify(weights)],
    [PROFILE_KEY, JSON.stringify(profile)],
  ]);
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove([LOG_KEY, WEIGHT_KEY, PROFILE_KEY]);
}
