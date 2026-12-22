// api/analyzeFood.ts
// Sends the food photo + plate measurements to Claude Vision.
// Returns a structured list of food items with weight and calorie estimates.

import RNFS from 'react-native-fs';
import Config from 'react-native-config';
import type { DetectionResult, FoodItem } from '../types';

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
// process.env does not exist at runtime in React Native, so the key was always ''.
// Read it from .env via react-native-config instead.
const API_KEY = Config.ANTHROPIC_API_KEY ?? '';

const MODEL = 'claude-opus-4-5';

export async function analyzeFood(
  imagePath: string,
  detection: DetectionResult
): Promise<FoodItem[]> {
  if (!API_KEY) {
    throw new Error('Missing ANTHROPIC_API_KEY. Add it to .env and rebuild the app.');
  }

  // Read image as base64
  const base64 = await RNFS.readFile(imagePath, 'base64');

  // Build context string from measurements
  const plateContext = detection.plateDetected
    ? `The plate diameter is ${Math.round(detection.plateDiameterMm)}mm (${plateSizeLabel(detection.plateDiameterMm)}). Use this to estimate food portion sizes accurately.`
    : `No plate was detected. Estimate portion sizes from visual cues and common serving sizes.`;

  const prompt = `You are a precise nutrition analyst. Analyze this food photo and return a JSON array of food items.

${plateContext}

For each distinct food item visible, return:
- id: unique string (e.g. "item_1")
- name: specific food name (e.g. "grilled chicken breast", not just "chicken")
- estimatedWeightG: weight in grams (use plate size reference if available)
- caloriesPer100g: calories per 100g for this specific food and preparation
- plateFraction: fraction of plate area this item covers (0.0–1.0, all items should roughly sum to 1.0)
- cookingMethod: one of "grilled", "fried", "steamed", "boiled", "raw", "baked", "stir_fried", "pan_seared", "roasted", "unknown"
- cuisineType: one of "american", "italian", "asian", "mexican", "mediterranean", "indian", "japanese", "fast_food", "unknown"
- notes: any relevant notes (e.g. "appears to have sauce", "visible oil sheen")

Be specific about preparation — "deep fried chicken" vs "grilled chicken" have very different calorie densities.
If you see sauces, dressings, or toppings, list them separately.

Respond ONLY with a valid JSON array. No markdown, no explanation, no backticks.`;

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1500,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/jpeg',
                data: base64,
              },
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const rawText = data?.content?.[0]?.text ?? '';

  const parsed = extractJsonArray(rawText);
  if (!parsed) {
    throw new Error('Could not parse food analysis response. Please try again.');
  }

  // Map to our FoodItem type and compute totalCalories.
  // Use the sanitized numbers for totalCalories too — otherwise a missing field gives NaN.
  return parsed.map((raw: any, i: number) => {
    const weight = Number(raw?.estimatedWeightG) || 100;
    const cal100 = Number(raw?.caloriesPer100g) || 100;
    return {
      // Index suffix keeps ids unique even if the model repeats one (React keys)
      id: `${raw?.id ?? 'item'}_${i}`,
      name: raw?.name ?? 'Unknown food',
      estimatedWeightG: weight,
      caloriesPer100g: cal100,
      totalCalories: Math.round((cal100 / 100) * weight),
      plateFraction: Number(raw?.plateFraction) || 0.2,
      cookingMethod: raw?.cookingMethod ?? 'unknown',
      cuisineType: raw?.cuisineType ?? 'unknown',
      notes: raw?.notes ?? '',
      isEdited: false,
    };
  });
}

// Models sometimes wrap JSON in ```json fences or add a sentence around it,
// even when told not to. Pull out the first [...] block instead of failing.
function extractJsonArray(text: string): any[] | null {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  try {
    const result = JSON.parse(cleaned.slice(start, end + 1));
    return Array.isArray(result) ? result : null;
  } catch {
    return null;
  }
}

function plateSizeLabel(diamMm: number): string {
  if (diamMm < 160) return 'side plate ~6"';
  if (diamMm < 220) return 'salad plate ~8"';
  if (diamMm < 270) return 'dinner plate ~10"';
  return 'large plate ~12"+';
}
