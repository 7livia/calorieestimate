// components/AddFoodItemModal.tsx
// Full-screen picker for adding a missed item on the analysis screen:
// search real foods, choose the amount, add it with its actual nutrition.

import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import type { FoodResult } from '../api/foodSearch';
import { FoodPicker } from './FoodPicker';
import { FoodAmountPanel } from './FoodAmountPanel';
import { colors } from '../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onAdd: (food: FoodResult, grams: number) => void;
}

export function AddFoodItemModal({ visible, onClose, onAdd }: Props) {
  const [selected, setSelected] = useState<FoodResult | null>(null);

  const close = () => {
    setSelected(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <TouchableOpacity onPress={close} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.close}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Add item</Text>
          <View style={{ width: 20 }} />
        </View>

        {visible && (
          <FoodPicker selectedId={selected?.id} onSelect={setSelected} bottomPadding={selected ? 240 : 24} />
        )}

        {selected && (
          <FoodAmountPanel
            food={selected}
            confirmLabel={kcal => `Add to meal · ${kcal} kcal`}
            onConfirm={grams => {
              onAdd(selected, grams);
              setSelected(null);
            }}
            style={styles.panel}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  close: { color: colors.textMuted, fontSize: 20 },
  title: { color: colors.text, fontSize: 17, fontWeight: '800' },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
