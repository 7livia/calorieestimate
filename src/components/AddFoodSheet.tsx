// components/AddFoodSheet.tsx
// Bottom sheet shown when tapping "+": choose food manually, scan a barcode,
// or photograph the plate.

import React from 'react';
import { Modal, View, Text, TouchableOpacity, Pressable, StyleSheet } from 'react-native';
import { MEAL_TYPES } from '../utils/logStorage';
import type { MealType } from '../utils/logStorage';
import { colors, radius } from '../theme';

interface Props {
  visible: boolean;
  mealType: MealType | null;   // which section the + belongs to (null = main button)
  onManual: () => void;
  onBarcode: () => void;
  onCamera: () => void;
  onClose: () => void;
}

export function AddFoodSheet({ visible, mealType, onManual, onBarcode, onCamera, onClose }: Props) {
  const meal = MEAL_TYPES.find(m => m.key === mealType);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Tap outside to close */}
      <Pressable style={styles.backdrop} onPress={onClose} />

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>{meal ? `Add to ${meal.label}` : 'Log food'}</Text>

        <TouchableOpacity style={styles.option} onPress={onManual} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: colors.purpleSoft }]}>
            <Text style={styles.icon}>🔍</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Choose food manually</Text>
            <Text style={styles.optionSub}>Search the food database and enter the amount</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.option} onPress={onBarcode} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(96,165,250,0.15)' }]}>
            <Text style={styles.icon}>▥</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Scan barcode</Text>
            <Text style={styles.optionSub}>Packaged food — exact label nutrition</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.option} onPress={onCamera} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: colors.pinkSoft }]}>
            <Text style={styles.icon}>📷</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Camera</Text>
            <Text style={styles.optionSub}>Snap your plate with a card next to it for scale</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancel} onPress={onClose}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    paddingBottom: 28,
    gap: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginBottom: 6,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 4 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.input,
    borderRadius: radius.md,
    padding: 14,
  },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 22, color: '#60a5fa' },
  optionTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  optionSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  cancel: { alignItems: 'center', paddingVertical: 10, marginTop: 2 },
  cancelText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
});
