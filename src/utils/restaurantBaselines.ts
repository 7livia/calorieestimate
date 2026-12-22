// utils/restaurantBaselines.ts
// Applies restaurant-realistic cooking oil/butter calorie baselines.
// Based on published restaurant nutrition studies and chain menu disclosures.
//
// The core insight: people using AI calorie tracking are likely eating out.
// Home cooks measure; restaurant cooks don't — they use standard mise en place.
// These are per-serving averages, not maximums.

import type { FoodItem, CookingBaseline } from '../types';

interface BaselineRule {
  condition: (item: FoodItem) => boolean;
  baseline: Omit<CookingBaseline, 'itemId'>;
}

// ─────────────────────────────────────────────────────────
// Baseline database
// Sources: USDA restaurant studies, chain menu data (2022-24),
//          Johnson et al. "Hidden fats in restaurant meals" (2019)
// ─────────────────────────────────────────────────────────
const BASELINE_RULES: BaselineRule[] = [
  // Stir fry — wok cooking uses a lot of oil, heat is high so it absorbs
  {
    condition: (item) =>
      item.cookingMethod === 'stir_fried' ||
      (item.cuisineType === 'asian' && item.cookingMethod === 'unknown'),
    baseline: {
      method: 'Stir fry / wok oil',
      addedCalories: 220,
      description: '~2 tbsp neutral oil per serving (restaurant wok standard)',
    },
  },

  // Pan seared proteins — butter basting is standard in most restaurants
  {
    condition: (item) =>
      item.cookingMethod === 'pan_seared' &&
      (item.name.toLowerCase().includes('chicken') ||
        item.name.toLowerCase().includes('fish') ||
        item.name.toLowerCase().includes('salmon') ||
        item.name.toLowerCase().includes('steak') ||
        item.name.toLowerCase().includes('pork')),
    baseline: {
      method: 'Pan sear butter baste',
      addedCalories: 150,
      description: '~1–1.5 tbsp butter (restaurant finishing standard)',
    },
  },

  // Pasta — almost always finished in butter or olive oil
  {
    condition: (item) =>
      item.name.toLowerCase().includes('pasta') ||
      item.name.toLowerCase().includes('spaghetti') ||
      item.name.toLowerCase().includes('fettuccine') ||
      item.name.toLowerCase().includes('penne') ||
      item.name.toLowerCase().includes('linguine') ||
      item.name.toLowerCase().includes('noodle'),
    baseline: {
      method: 'Pasta finishing fat',
      addedCalories: 130,
      description: '~1 tbsp olive oil or butter (pasta finish standard)',
    },
  },

  // Grilled proteins — usually brushed with oil before/during grilling
  {
    condition: (item) =>
      item.cookingMethod === 'grilled' &&
      (item.name.toLowerCase().includes('chicken') ||
        item.name.toLowerCase().includes('steak') ||
        item.name.toLowerCase().includes('fish') ||
        item.name.toLowerCase().includes('shrimp') ||
        item.name.toLowerCase().includes('salmon')),
    baseline: {
      method: 'Grill oil brush',
      addedCalories: 60,
      description: '~0.5 tbsp oil (standard grill prep)',
    },
  },

  // Fried rice — combination of oil + eggs + soy
  {
    condition: (item) =>
      item.name.toLowerCase().includes('fried rice'),
    baseline: {
      method: 'Fried rice oil',
      addedCalories: 180,
      description: '~1.5 tbsp oil (restaurant fried rice standard)',
    },
  },

  // Restaurant salads — dressing poured vs drizzled
  {
    condition: (item) =>
      item.name.toLowerCase().includes('salad') &&
      item.name.toLowerCase().includes('dressing'),
    baseline: {
      method: 'Restaurant dressing pour',
      addedCalories: 120,
      description: '~3 tbsp vs 1 tbsp assumed (restaurant over-pour)',
    },
  },

  // Roasted vegetables — usually generously oiled
  {
    condition: (item) =>
      item.cookingMethod === 'roasted' &&
      (item.name.toLowerCase().includes('vegetable') ||
        item.name.toLowerCase().includes('veggie') ||
        item.name.toLowerCase().includes('potato') ||
        item.name.toLowerCase().includes('broccoli') ||
        item.name.toLowerCase().includes('cauliflower') ||
        item.name.toLowerCase().includes('carrot') ||
        item.name.toLowerCase().includes('asparagus')),
    baseline: {
      method: 'Roasted vegetable oil',
      addedCalories: 80,
      description: '~1 tbsp olive oil toss (restaurant roast standard)',
    },
  },

  // Curries — coconut milk or ghee base
  {
    condition: (item) =>
      item.name.toLowerCase().includes('curry') ||
      item.name.toLowerCase().includes('tikka') ||
      item.name.toLowerCase().includes('korma') ||
      item.name.toLowerCase().includes('masala'),
    baseline: {
      method: 'Curry fat base',
      addedCalories: 200,
      description: '~2 tbsp ghee/oil + coconut cream (restaurant curry base)',
    },
  },

  // Sautéed anything
  {
    condition: (item) =>
      item.name.toLowerCase().includes('sautéed') ||
      item.name.toLowerCase().includes('sauteed'),
    baseline: {
      method: 'Sauté oil',
      addedCalories: 100,
      description: '~1 tbsp butter or oil (standard sauté)',
    },
  },
];

// ─────────────────────────────────────────────────────────
// Main function
// ─────────────────────────────────────────────────────────
export function applyRestaurantBaselines(items: FoodItem[]): {
  items: FoodItem[];
  baselines: CookingBaseline[];
} {
  const appliedBaselines: CookingBaseline[] = [];
  const seenMethods = new Set<string>();

  for (const item of items) {
    for (const rule of BASELINE_RULES) {
      if (rule.condition(item)) {
        // Don't double-apply the same method across multiple items
        if (!seenMethods.has(rule.baseline.method)) {
          seenMethods.add(rule.baseline.method);
          appliedBaselines.push({ ...rule.baseline });
        }
      }
    }
  }

  return { items, baselines: appliedBaselines };
}

// ─────────────────────────────────────────────────────────
// Uncertainty multiplier based on dining context
// ─────────────────────────────────────────────────────────
export function getUncertaintyRange(cuisineType: string): { min: number; max: number } {
  // Fast food has nutrition disclosures → tighter range
  if (cuisineType === 'fast_food') return { min: 0.95, max: 1.05 };
  // Chain restaurants have published data but portion variance
  if (['american', 'italian', 'mexican'].includes(cuisineType)) return { min: 0.85, max: 1.15 };
  // Independent restaurants — much higher variance
  return { min: 0.80, max: 1.20 };
}
