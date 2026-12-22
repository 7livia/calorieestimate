// FoodAnalysisScreen.tsx
// Screen 2: Takes the captured photo + scale measurements, sends to Claude Vision,
// renders editable food item cards, applies restaurant baselines, calculates calories.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Animated,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import type { DetectionResult, FoodItem, CookingBaseline } from './types';
import { FoodItemCard } from './components/FoodItemCard';
import { CalorieBreakdown } from './components/CalorieBreakdown';
import { analyzeFood } from './api/analyzeFood';
import { applyRestaurantBaselines } from './utils/restaurantBaselines';
import { MealTypePicker } from './components/MealTypePicker';
import { AddFoodItemModal } from './components/AddFoodItemModal';
import type { FoodResult } from './api/foodSearch';
import { guessMealType } from './utils/logStorage';
import type { MealType } from './utils/logStorage';

interface Props {
  imagePath: string;
  detection: DetectionResult;
  initialMealType?: MealType;   // preselected from a Today's meals section
  onBack: () => void;
  onComplete: (result: FinalResult) => void;
}

export interface FinalResult {
  imagePath: string;
  detection: DetectionResult;
  foodItems: FoodItem[];
  baselines: CookingBaseline[];
  totalCalories: number;
  totalMin: number;
  totalMax: number;
  mealType: MealType;
}

type Phase = 'analyzing' | 'editing' | 'calculating' | 'done';

export default function FoodAnalysisScreen({ imagePath, detection, initialMealType, onBack, onComplete }: Props) {
  const [phase, setPhase] = useState<Phase>('analyzing');
  const [mealType, setMealType] = useState<MealType>(initialMealType ?? guessMealType());
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [baselines, setBaselines] = useState<CookingBaseline[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const animateIn = useCallback(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  // Bumping this re-runs the analysis (Retry button)
  const [attempt, setAttempt] = useState(0);

  // Step 1: On mount (and on retry), send photo to Claude
  useEffect(() => {
    let cancelled = false; // user may tap "Retake" before the request finishes
    setPhase('analyzing');
    setError(null);
    (async () => {
      try {
        const items = await analyzeFood(imagePath, detection);
        if (cancelled) return;
        if (items.length === 0) {
          setError('No food was recognised in this photo. Retake it, or add items manually.');
        }
        const baselineItems = applyRestaurantBaselines(items);
        setFoodItems(baselineItems.items);
        setBaselines(baselineItems.baselines);
        setPhase('editing');
        animateIn();
      } catch (e: any) {
        if (cancelled) return;
        setError(e?.message ?? 'Analysis failed. Please try again.');
        setPhase('editing');
        // Also animate in here, or manually added items would stay at opacity 0
        animateIn();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // Update a single food item field
  const handleItemChange = useCallback((id: string, changes: Partial<FoodItem>) => {
    setFoodItems(prev =>
      prev.map(item =>
        item.id === id ? { ...item, ...changes, isEdited: true } : item
      )
    );
  }, []);

  const handleDeleteItem = useCallback((id: string) => {
    setFoodItems(prev => prev.filter(item => item.id !== id));
  }, []);

  // "+ Add item" opens a real food search instead of adding a blank item
  const [addOpen, setAddOpen] = useState(false);
  const handleAddItem = useCallback(() => setAddOpen(true), []);

  const handleAddFood = useCallback((food: FoodResult, grams: number) => {
    const newItem: FoodItem = {
      id: `added_${Date.now()}`,
      name: food.brand ? `${food.name} (${food.brand})` : food.name,
      estimatedWeightG: Math.round(grams),
      caloriesPer100g: food.kcalPer100g,
      totalCalories: Math.round((food.kcalPer100g * grams) / 100),
      plateFraction: 0,
      cookingMethod: 'unknown',
      isEdited: true,
    };
    setFoodItems(prev => [...prev, newItem]);
    setError(null);
    setAddOpen(false);
  }, []);

  // Recalculate totals from current items
  const totals = React.useMemo(() => {
    const baseTotal = foodItems.reduce((sum, item) => {
      const cal = (item.caloriesPer100g / 100) * item.estimatedWeightG;
      return sum + cal;
    }, 0);
    const baselineTotal = baselines.reduce((sum, b) => sum + b.addedCalories, 0);
    const total = baseTotal + baselineTotal;
    return {
      base: Math.round(baseTotal),
      baselineAdd: Math.round(baselineTotal),
      total: Math.round(total),
      min: Math.round(total * 0.85),
      max: Math.round(total * 1.15),
    };
  }, [foodItems, baselines]);

  const handleProceed = useCallback(() => {
    onComplete({
      imagePath,
      detection,
      foodItems,
      baselines,
      totalCalories: totals.total,
      totalMin: totals.min,
      totalMax: totals.max,
      mealType,
    });
  }, [foodItems, baselines, totals, mealType]);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={styles.backText}>← Retake</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Food analysis</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Thumbnail strip */}
      <View style={styles.thumbStrip}>
        <Image source={{ uri: `file://${imagePath}` }} style={styles.thumb} resizeMode="cover" />
        <View style={styles.thumbMeta}>
          {detection.plateDetected ? (
            <>
              <Text style={styles.thumbMetaTitle}>Plate detected</Text>
              <Text style={styles.thumbMetaSub}>
                ⌀ {Math.round(detection.plateDiameterMm)} mm · {Math.round(detection.pxPerMm * 10) / 10} px/mm
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.thumbMetaTitle}>No plate detected</Text>
              <Text style={styles.thumbMetaSub}>Estimating from food appearance</Text>
            </>
          )}
          <View style={styles.confidencePill}>
            <Text style={styles.confidencePillText}>
              Scale confidence {Math.round(detection.confidence * 100)}%
            </Text>
          </View>
        </View>
      </View>

      {/* Analyzing state */}
      {phase === 'analyzing' && (
        <View style={styles.analyzingContainer}>
          <ActivityIndicator size="large" color="#c084fc" />
          <Text style={styles.analyzingText}>Identifying food items…</Text>
          <Text style={styles.analyzingSub}>Claude is analysing your photo</Text>
        </View>
      )}

      {/* Error state */}
      {error && phase === 'editing' && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <View style={styles.errorActions}>
            <TouchableOpacity onPress={() => setAttempt(a => a + 1)}>
              <Text style={styles.errorAction}>Retry</Text>
            </TouchableOpacity>
            {foodItems.length === 0 && (
              <TouchableOpacity onPress={handleAddItem}>
                <Text style={styles.errorAction}>Add food manually</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Editing phase */}
      {phase === 'editing' && foodItems.length > 0 && (
        <Animated.View
          style={[
            styles.flex,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Section label */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Detected food items</Text>
              <Text style={styles.sectionSub}>Tap any field to correct it</Text>
            </View>

            {/* Food item cards */}
            {foodItems.map((item, index) => (
              <FoodItemCard
                key={item.id}
                item={item}
                index={index}
                plateDiameterMm={detection.plateDiameterMm}
                onChange={handleItemChange}
                onDelete={handleDeleteItem}
              />
            ))}

            {/* Add item button */}
            <TouchableOpacity style={styles.addItemBtn} onPress={handleAddItem} activeOpacity={0.7}>
              <Text style={styles.addItemText}>+ Add a missing food</Text>
            </TouchableOpacity>

            {/* Restaurant baselines */}
            {baselines.length > 0 && (
              <View style={styles.baselinesCard}>
                <Text style={styles.baselinesTitle}>
                  Restaurant cooking estimate
                </Text>
                <Text style={styles.baselinesSub}>
                  Applied automatically based on detected cuisine & cooking method
                </Text>
                {baselines.map((b, i) => (
                  <View key={i} style={styles.baselineRow}>
                    <View style={styles.baselineLeft}>
                      <Text style={styles.baselineMethod}>{b.method}</Text>
                      <Text style={styles.baselineDesc}>{b.description}</Text>
                    </View>
                    <Text style={styles.baselineCal}>+{b.addedCalories} cal</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Calorie breakdown */}
            <CalorieBreakdown
              foodItems={foodItems}
              baselines={baselines}
              totals={totals}
            />

            {/* Log button */}
            <Text style={styles.mealLabel}>Add to</Text>
            <MealTypePicker value={mealType} onChange={setMealType} />

            <TouchableOpacity style={styles.logBtn} onPress={handleProceed} activeOpacity={0.85}>
              <Text style={styles.logBtnText}>Log {totals.total} calories</Text>
              <Text style={styles.logBtnRange}>
                Range: {totals.min}–{totals.max} cal
              </Text>
            </TouchableOpacity>

            <View style={{ height: 40 }} />
          </ScrollView>
        </Animated.View>
      )}
      <AddFoodItemModal visible={addOpen} onClose={() => setAddOpen(false)} onAdd={handleAddFood} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0f0b16' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {},
  backText: { color: '#c084fc', fontSize: 15, fontWeight: '600' },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  thumbStrip: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#1c1528',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  thumb: { width: 90, height: 90 },
  thumbMeta: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
    gap: 3,
  },
  thumbMetaTitle: { color: '#fff', fontSize: 14, fontWeight: '600' },
  thumbMetaSub: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
  confidencePill: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 0.5,
    borderColor: 'rgba(192,132,252,0.4)',
  },
  confidencePillText: { color: '#c084fc', fontSize: 11, fontWeight: '600' },
  analyzingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  analyzingText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  analyzingSub: { color: 'rgba(255,255,255,0.4)', fontSize: 13 },
  errorBanner: {
    margin: 16,
    padding: 14,
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  errorText: { color: '#f87171', fontSize: 14 },
  errorActions: { flexDirection: 'row', gap: 20, marginTop: 10 },
  errorAction: { color: '#fff', fontSize: 14, fontWeight: '700' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  sectionHeader: { marginBottom: 4 },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  sectionSub: { color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 2 },
  addItemBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderStyle: 'dashed',
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addItemText: { color: 'rgba(255,255,255,0.5)', fontSize: 14, fontWeight: '600' },
  baselinesCard: {
    backgroundColor: '#1c1528',
    borderRadius: 14,
    padding: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(251,191,36,0.25)',
    gap: 10,
  },
  baselinesTitle: { color: '#fbbf24', fontSize: 13, fontWeight: '700' },
  baselinesSub: { color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: -4 },
  baselineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  baselineLeft: { flex: 1, gap: 2 },
  baselineMethod: { color: '#fff', fontSize: 13, fontWeight: '600' },
  baselineDesc: { color: 'rgba(255,255,255,0.4)', fontSize: 11 },
  baselineCal: { color: '#fbbf24', fontSize: 13, fontWeight: '700' },
  mealLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 8,
  },
  logBtn: {
    backgroundColor: '#f472b6',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
    gap: 2,
  },
  logBtnText: { color: '#000', fontSize: 17, fontWeight: '800' },
  logBtnRange: { color: 'rgba(0,0,0,0.5)', fontSize: 12, fontWeight: '500' },
});
