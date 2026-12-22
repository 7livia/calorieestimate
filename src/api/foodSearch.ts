// api/foodSearch.ts
// Food lookup:
//  - searchCommonFoods: instant, offline search of the built-in generic foods list
//  - searchFoods: Open Food Facts text search (free, no API key) — branded products
//  - getProductByBarcode: Open Food Facts product lookup by EAN/UPC (no AI)
// https://openfoodfacts.github.io/openfoodfacts-server/api/
//
// Their search endpoint is rate-limited (~10 requests/min per user), so the
// screen searches when the user submits, not on every keystroke.

import { COMMON_FOODS } from '../data/commonFoods';

export interface FoodResult {
  id: string;
  source: 'common' | 'off';
  name: string;
  brand: string;
  kcalPer100g: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
  servingG?: number;      // label serving size in grams, if known
}

const SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';
const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product';
// OFF asks apps to identify themselves
const USER_AGENT = 'CalorieEstimate/0.1 (Android; personal project)';

export async function searchFoods(query: string, signal?: AbortSignal): Promise<FoodResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const params = [
    `search_terms=${encodeURIComponent(q)}`,
    'search_simple=1',
    'action=process',
    'json=1',
    'page_size=30',
    'sort_by=unique_scans_n', // most-scanned (common) products first
    'fields=code,product_name,generic_name,brands,nutriments,serving_quantity',
  ].join('&');

  const res = await fetch(`${SEARCH_URL}?${params}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal,
  });
  if (res.status === 429) throw new Error('Too many searches — wait a minute and try again.');
  if (!res.ok) throw new Error(`Food search failed (${res.status}). Check your connection.`);

  const data = await res.json();
  const products: any[] = Array.isArray(data?.products) ? data.products : [];

  const results: FoodResult[] = [];
  const seen = new Set<string>();
  for (const p of products) {
    const n = p?.nutriments ?? {};
    // Prefer kcal; fall back to kJ ÷ 4.184
    let kcal = toNum(n['energy-kcal_100g']);
    if (kcal === undefined) {
      const kj = toNum(n['energy-kj_100g']) ?? toNum(n['energy_100g']);
      if (kj !== undefined) kcal = kj / 4.184;
    }
    const name = String(p?.product_name || p?.generic_name || '').trim();
    if (!name || kcal === undefined || kcal < 0 || kcal > 950) continue; // skip junk rows

    const brand = String(p?.brands || '').split(',')[0].trim();
    const dedupeKey = `${name.toLowerCase()}|${brand.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const serving = toNum(p?.serving_quantity);
    results.push({
      id: String(p?.code || dedupeKey),
      source: 'off',
      name,
      brand,
      kcalPer100g: Math.round(kcal),
      proteinPer100g: toNum(n['proteins_100g']),
      carbsPer100g: toNum(n['carbohydrates_100g']),
      fatPer100g: toNum(n['fat_100g']),
      servingG: serving && serving > 0 && serving < 2000 ? serving : undefined,
    });
  }
  return results;
}

// ─── Built-in common foods ─────────────────────────────────────

// Lowercase and drop Albanian/other accents so "fergese" finds "Fërgesë"
function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ëèéêē]/g, 'e')
    .replace(/[çć]/g, 'c')
    .replace(/[àáâä]/g, 'a')
    .replace(/[òóôö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ìíîï]/g, 'i');
}

const FOLDED = COMMON_FOODS.map(f => ({ food: f, text: fold(f.keywords) }));

/** Every query word must start a word in the food's name/keywords. Instant, offline. */
export function searchCommonFoods(query: string, limit = 12): FoodResult[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const hits = FOLDED.filter(({ text }) => {
    const tokens = text.split(/[\s,()/]+/);
    return words.every(w => tokens.some(t => t.startsWith(w)));
  });
  // Names that start with the query first
  const q = words.join(' ');
  hits.sort((a, b) => Number(fold(b.food.name).startsWith(q)) - Number(fold(a.food.name).startsWith(q)));
  return hits.slice(0, limit).map(({ food }) => ({
    id: food.id,
    source: 'common',
    name: food.name,
    brand: '',
    kcalPer100g: food.kcalPer100g,
    proteinPer100g: food.proteinPer100g,
    carbsPer100g: food.carbsPer100g,
    fatPer100g: food.fatPer100g,
    servingG: food.servingG,
  }));
}

// ─── Barcode lookup ────────────────────────────────────────────

/**
 * Looks up a packaged product by its barcode number in Open Food Facts.
 * Returns null if the product isn't in the database or has no calorie data.
 */
export async function getProductByBarcode(code: string, signal?: AbortSignal): Promise<FoodResult | null> {
  const clean = code.replace(/\D/g, '');
  if (clean.length < 8) return null;

  const fields = 'code,product_name,generic_name,brands,nutriments,serving_quantity';
  const res = await fetch(`${PRODUCT_URL}/${clean}.json?fields=${fields}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal,
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Lookup failed (${res.status}). Check your connection.`);

  const data = await res.json();
  if (data?.status !== 1 || !data?.product) return null;
  const p = data.product;
  const n = p.nutriments ?? {};
  let kcal = toNum(n['energy-kcal_100g']);
  if (kcal === undefined) {
    const kj = toNum(n['energy-kj_100g']) ?? toNum(n['energy_100g']);
    if (kj !== undefined) kcal = kj / 4.184;
  }
  const name = String(p.product_name || p.generic_name || '').trim();
  if (!name || kcal === undefined) return null;
  const serving = toNum(p.serving_quantity);

  return {
    id: String(p.code || clean),
    source: 'off',
    name,
    brand: String(p.brands || '').split(',')[0].trim(),
    kcalPer100g: Math.round(kcal),
    proteinPer100g: toNum(n['proteins_100g']),
    carbsPer100g: toNum(n['carbohydrates_100g']),
    fatPer100g: toNum(n['fat_100g']),
    servingG: serving && serving > 0 && serving < 2000 ? serving : undefined,
  };
}

function toNum(v: unknown): number | undefined {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : undefined;
}
