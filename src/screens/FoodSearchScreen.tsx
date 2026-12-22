// screens/FoodSearchScreen.tsx
// "Choose food manually": search common foods (instant) and Open Food Facts
// (branded products), pick an amount and a meal, and log it without a photo.

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { FoodResult } from '../api/foodSearch';
import { saveFoodLog, guessMealType } from '../utils/logStorage';
import type { MealType } from '../utils/logStorage';
import { FoodPicker } from '../components/FoodPicker';
import { FoodAmountPanel } from '../components/FoodAmountPanel';
import type { FoodSearchNavigationProp, FoodSearchRouteProp } from '../navigation/types';
import { colors } from '../theme';

export default function FoodSearchScreen() {
  const navigation = useNavigation<FoodSearchNavigationProp>();
  const route = useRoute<FoodSearchRouteProp>();

  const [selected, setSelected] = useState<FoodResult | null>(null);
  const [mealType, setMealType] = useState<MealType>(route.params?.mealType ?? guessMealType());
  const [saving, setSaving] = useState(false);

  const handleAdd = async (grams: number, kcal: number) => {
    if (!selected || saving) return;
    setSaving(true);
    try {
      const label = selected.brand ? `${selected.name} (${selected.brand})` : selected.name;
      await saveFoodLog({ name: `${label} · ${Math.round(grams)} g`, grams, calories: kcal }, mealType);
      navigation.goBack();
    } catch (e: any) {
      setSaving(false);
      Alert.alert('Could not save', String(e?.message ?? e));
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={styles.close}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Choose food</Text>
        <View style={{ width: 20 }} />
      </View>

      <FoodPicker selectedId={selected?.id} onSelect={setSelected} bottomPadding={selected ? 300 : 24} />

      {selected && (
        <FoodAmountPanel
          food={selected}
          mealType={mealType}
          onMealTypeChange={setMealType}
          busy={saving}
          onConfirm={handleAdd}
          style={styles.panel}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 12,
  },
  close: { color: colors.textMuted, fontSize: 20 },
  title: { color: colors.text, fontSize: 17, fontWeight: '800' },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
