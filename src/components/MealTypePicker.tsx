// components/MealTypePicker.tsx
// Row of chips: Breakfast · Lunch · Dinner · Snacks

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MEAL_TYPES } from '../utils/logStorage';
import type { MealType } from '../utils/logStorage';
import { colors } from '../theme';

interface Props {
  value: MealType;
  onChange: (m: MealType) => void;
}

export function MealTypePicker({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {MEAL_TYPES.map(m => {
        const active = m.key === value;
        return (
          <TouchableOpacity
            key={m.key}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(m.key)}
            activeOpacity={0.8}
          >
            <Text style={styles.icon}>{m.icon}</Text>
            <Text style={[styles.label, active && styles.labelActive]}>{m.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 2,
  },
  chipActive: { backgroundColor: colors.pinkSoft, borderColor: colors.pink },
  icon: { fontSize: 18 },
  label: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  labelActive: { color: colors.text },
});
