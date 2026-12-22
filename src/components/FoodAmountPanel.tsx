// components/FoodAmountPanel.tsx
// Bottom panel for a chosen food: amount in grams (+ "1 serving"), optional
// meal picker, and a confirm button showing the calories.
// Used by Search food, Barcode scan, and "+ Add item" on the analysis screen.

import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import type { FoodResult } from '../api/foodSearch';
import type { MealType } from '../utils/logStorage';
import { MealTypePicker } from './MealTypePicker';
import { colors, radius } from '../theme';

interface Props {
  food: FoodResult;
  mealType?: MealType;                     // omit to hide the meal picker
  onMealTypeChange?: (m: MealType) => void;
  confirmLabel?: (kcal: number) => string;
  busy?: boolean;
  onConfirm: (grams: number, kcal: number) => void;
  style?: object;
}

export function FoodAmountPanel({
  food,
  mealType,
  onMealTypeChange,
  confirmLabel = kcal => `Add ${kcal} kcal`,
  busy,
  onConfirm,
  style,
}: Props) {
  const [grams, setGrams] = useState(String(Math.round(food.servingG ?? 100)));
  useEffect(() => setGrams(String(Math.round(food.servingG ?? 100))), [food.id]);

  const g = parseFloat(grams.replace(',', '.'));
  const valid = Number.isFinite(g) && g > 0 && g <= 5000;
  const kcal = valid ? Math.round((food.kcalPer100g * g) / 100) : 0;

  return (
    <View style={[styles.panel, style]}>
      <Text style={styles.name} numberOfLines={1}>
        {food.name}{food.brand ? ` · ${food.brand}` : ''}
      </Text>
      <Text style={styles.per}>{food.kcalPer100g} kcal per 100 g</Text>

      <View style={styles.amountRow}>
        <Text style={styles.label}>Amount</Text>
        <View style={styles.gramsWrap}>
          <TextInput
            style={styles.gramsInput}
            value={grams}
            onChangeText={setGrams}
            keyboardType="decimal-pad"
            selectTextOnFocus
          />
          <Text style={styles.suffix}>g</Text>
        </View>
        {food.servingG ? (
          <TouchableOpacity onPress={() => setGrams(String(Math.round(food.servingG!)))}>
            <Text style={styles.servingLink}>1 serving ({Math.round(food.servingG)} g)</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {mealType && onMealTypeChange && <MealTypePicker value={mealType} onChange={onMealTypeChange} />}

      <TouchableOpacity
        style={[styles.btn, (!valid || busy) && { opacity: 0.5 }]}
        onPress={() => valid && !busy && onConfirm(g, kcal)}
        disabled={!valid || busy}
        activeOpacity={0.85}
      >
        <Text style={styles.btnText}>{busy ? 'Saving…' : confirmLabel(kcal)}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  name: { color: colors.text, fontSize: 16, fontWeight: '800' },
  per: { color: colors.textMuted, fontSize: 12, marginTop: -8 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  gramsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
  },
  gramsInput: { color: colors.text, fontSize: 16, fontWeight: '700', minWidth: 56, paddingVertical: 8 },
  suffix: { color: colors.textFaint, fontWeight: '600' },
  servingLink: { color: colors.purple, fontSize: 13, fontWeight: '600' },
  btn: { backgroundColor: colors.pink, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#000', fontSize: 16, fontWeight: '800' },
});
