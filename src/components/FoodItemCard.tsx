// components/FoodItemCard.tsx
// Individual food item card with inline editing.
// User can tap name, weight, or cooking method to edit.
// Recalculates calories live on change.

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Animated,
  LayoutAnimation,
  UIManager,
  Platform,
} from 'react-native';
import type { FoodItem } from '../types';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const COOKING_METHODS = [
  'grilled', 'fried', 'steamed', 'boiled', 'raw',
  'baked', 'stir_fried', 'pan_seared', 'roasted', 'unknown',
];

interface Props {
  item: FoodItem;
  index: number;
  plateDiameterMm: number;
  onChange: (id: string, changes: Partial<FoodItem>) => void;
  onDelete: (id: string) => void;
}

export function FoodItemCard({ item, index, plateDiameterMm, onChange, onDelete }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState(item.name);
  const [weightValue, setWeightValue] = useState(String(item.estimatedWeightG));
  const [cal100Value, setCal100Value] = useState(String(item.caloriesPer100g));

  const scaleAnim = useRef(new Animated.Value(1)).current;

  const liveCalories = Math.round(
    (parseFloat(cal100Value) || 0) / 100 * (parseFloat(weightValue) || 0)
  );

  const handleNameCommit = useCallback(() => {
    setEditingName(false);
    onChange(item.id, { name: nameValue });
  }, [nameValue]);

  const handleWeightCommit = useCallback(() => {
    const g = parseFloat(weightValue) || 0;
    onChange(item.id, {
      estimatedWeightG: g,
      totalCalories: Math.round((item.caloriesPer100g / 100) * g),
    });
  }, [weightValue, item.caloriesPer100g]);

  const handleCal100Commit = useCallback(() => {
    const cal = parseFloat(cal100Value) || 0;
    onChange(item.id, {
      caloriesPer100g: cal,
      totalCalories: Math.round((cal / 100) * item.estimatedWeightG),
    });
  }, [cal100Value, item.estimatedWeightG]);

  const handleMethodSelect = useCallback((method: string) => {
    onChange(item.id, { cookingMethod: method });
  }, []);

  const toggleExpand = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(prev => !prev);
  }, []);

  const handleDelete = useCallback(() => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => onDelete(item.id));
  }, []);

  const calorieColor = liveCalories > 600 ? '#f87171' : liveCalories > 350 ? '#fbbf24' : '#c084fc';

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
      {/* Edited badge */}
      {item.isEdited && (
        <View style={styles.editedBadge}>
          <Text style={styles.editedBadgeText}>edited</Text>
        </View>
      )}

      {/* Main row */}
      <TouchableOpacity onPress={toggleExpand} activeOpacity={0.75} style={styles.mainRow}>
        <View style={styles.indexCircle}>
          <Text style={styles.indexText}>{index + 1}</Text>
        </View>

        <View style={styles.nameBlock}>
          {editingName ? (
            <TextInput
              style={styles.nameInput}
              value={nameValue}
              onChangeText={setNameValue}
              onBlur={handleNameCommit}
              onSubmitEditing={handleNameCommit}
              autoFocus
              selectTextOnFocus
              returnKeyType="done"
            />
          ) : (
            <TouchableOpacity onPress={() => setEditingName(true)} hitSlop={{ top: 6, bottom: 6, left: 0, right: 0 }}>
              <Text style={styles.itemName} numberOfLines={1}>{nameValue}</Text>
            </TouchableOpacity>
          )}
          <Text style={styles.itemMeta}>
            {item.cookingMethod && item.cookingMethod !== 'unknown' ? item.cookingMethod.replace('_', ' ') : 'method unknown'} · {item.estimatedWeightG}g
          </Text>
        </View>

        <View style={styles.calBlock}>
          <Text style={[styles.calNumber, { color: calorieColor }]}>{liveCalories}</Text>
          <Text style={styles.calLabel}>cal</Text>
        </View>

        <Text style={[styles.chevron, expanded && styles.chevronOpen]}>›</Text>
      </TouchableOpacity>

      {/* Expanded editing panel */}
      {expanded && (
        <View style={styles.expandedPanel}>
          <View style={styles.divider} />

          {/* Weight input */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Weight (g)</Text>
            <TextInput
              style={styles.fieldInput}
              value={weightValue}
              onChangeText={setWeightValue}
              onBlur={handleWeightCommit}
              onSubmitEditing={handleWeightCommit}
              keyboardType="numeric"
              selectTextOnFocus
              returnKeyType="done"
            />
          </View>

          {/* Cal/100g input */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Cal / 100g</Text>
            <TextInput
              style={styles.fieldInput}
              value={cal100Value}
              onChangeText={setCal100Value}
              onBlur={handleCal100Commit}
              onSubmitEditing={handleCal100Commit}
              keyboardType="numeric"
              selectTextOnFocus
              returnKeyType="done"
            />
          </View>

          {/* Plate fraction */}
          {plateDiameterMm > 0 && (
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Plate coverage</Text>
              <Text style={styles.fieldStatic}>
                ~{Math.round(item.plateFraction * 100)}% of plate
              </Text>
            </View>
          )}

          {/* Cooking method picker */}
          <Text style={[styles.fieldLabel, { marginBottom: 8 }]}>Cooking method</Text>
          <View style={styles.methodGrid}>
            {COOKING_METHODS.map(method => (
              <TouchableOpacity
                key={method}
                style={[
                  styles.methodChip,
                  item.cookingMethod === method && styles.methodChipActive,
                ]}
                onPress={() => handleMethodSelect(method)}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.methodChipText,
                  item.cookingMethod === method && styles.methodChipTextActive,
                ]}>
                  {method.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Notes from Claude */}
          {item.notes ? (
            <View style={styles.notesRow}>
              <Text style={styles.notesLabel}>AI note: </Text>
              <Text style={styles.notesText}>{item.notes}</Text>
            </View>
          ) : null}

          {/* Delete */}
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
            <Text style={styles.deleteText}>Remove item</Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1c1528',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  editedBadge: {
    position: 'absolute',
    top: 8,
    right: 36,
    backgroundColor: 'rgba(96,165,250,0.2)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    zIndex: 10,
  },
  editedBadgeText: {
    color: '#60a5fa',
    fontSize: 10,
    fontWeight: '600',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  indexCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '700',
  },
  nameBlock: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  nameInput: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    borderBottomWidth: 1,
    borderBottomColor: '#c084fc',
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  itemMeta: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
  },
  calBlock: {
    alignItems: 'flex-end',
  },
  calNumber: {
    fontSize: 20,
    fontWeight: '800',
  },
  calLabel: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 11,
    marginTop: -2,
  },
  chevron: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 20,
    transform: [{ rotate: '0deg' }],
  },
  chevronOpen: {
    transform: [{ rotate: '90deg' }],
  },
  expandedPanel: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  divider: {
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginBottom: 4,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
  },
  fieldInput: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(192,132,252,0.5)',
    minWidth: 70,
    textAlign: 'right',
    paddingVertical: 2,
  },
  fieldStatic: {
    color: '#fff',
    fontSize: 13,
  },
  methodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  methodChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'transparent',
  },
  methodChipActive: {
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderColor: 'rgba(192,132,252,0.5)',
  },
  methodChipText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
  },
  methodChipTextActive: {
    color: '#c084fc',
    fontWeight: '600',
  },
  notesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 8,
    padding: 10,
  },
  notesLabel: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 12,
    fontStyle: 'italic',
  },
  notesText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    flex: 1,
  },
  deleteBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  deleteText: {
    color: '#f87171',
    fontSize: 13,
    fontWeight: '600',
  },
});
