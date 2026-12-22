// types.ts — shared types for the calorie camera module

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  aspectScore: number;
}

export interface DetectionResult {
  cardDetected: boolean;
  plateDetected: boolean;
  cardBox: BoundingBox | null;
  plateBox: BoundingBox | null;

  // Scale
  pxPerMm: number;

  // Plate measurement
  plateDiameterMm: number;
  plateDiameterPx: number;

  // Detection quality (0–1)
  confidence: number;

  // Where the scale came from: a detected card, or the on-screen card guide
  // (used when no card is detected — assumes the card was lined up with it)
  scaleSource?: 'card' | 'guide';

  // Original frame dimensions
  frameWidth: number;
  frameHeight: number;
}

export interface FoodEstimate {
  // From measurement
  plateDiameterMm: number;
  plateAreaCm2: number;

  // From AI description
  foodItems: FoodItem[];
  totalCalories: number;
  totalCaloriesMin: number;
  totalCaloriesMax: number;

  // Restaurant oil/cooking baselines applied
  cookingBaselines: CookingBaseline[];
}

export interface FoodItem {
  id: string;
  name: string;
  estimatedWeightG: number;
  caloriesPer100g: number;
  totalCalories: number;
  // Fraction of the plate this item occupies (0–1)
  plateFraction: number;
  // Returned by the AI; used by restaurant baselines + the method picker
  cookingMethod?: string;
  cuisineType?: string;
  notes?: string;
  // Can be edited by user
  isEdited: boolean;
}

export interface CookingBaseline {
  method: string;        // e.g. "stir fry", "pan seared"
  addedCalories: number; // e.g. 250
  description: string;   // e.g. "~2 tbsp wok oil (restaurant baseline)"
}
