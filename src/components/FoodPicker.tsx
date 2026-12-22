// components/FoodPicker.tsx
// Search box + results list.
//  - Common foods (built-in) appear instantly as you type
//  - Pressing Search also queries Open Food Facts for branded products
// Used by the Search food screen and by "+ Add item" on the analysis screen.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { searchFoods, searchCommonFoods } from '../api/foodSearch';
import type { FoodResult } from '../api/foodSearch';
import { colors, radius } from '../theme';

interface Props {
  selectedId?: string | null;
  onSelect: (food: FoodResult) => void;
  bottomPadding?: number; // room for a panel overlaying the list
}

export function FoodPicker({ selectedId, onSelect, bottomPadding = 24 }: Props) {
  const [query, setQuery] = useState('');
  const [online, setOnline] = useState<FoodResult[]>([]);
  const [onlineFor, setOnlineFor] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  const common = useMemo(() => searchCommonFoods(query), [query]);
  const showOnline = onlineFor === query.trim() ? online : [];
  const results = [...common, ...showOnline];

  const runOnline = async () => {
    const q = query.trim();
    if (q.length < 2) return;
    Keyboard.dismiss();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      const r = await searchFoods(q, ctrl.signal);
      setOnline(r);
      setOnlineFor(q);
    } catch (e: any) {
      if (e?.name !== 'AbortError') setError(e?.message ?? 'Search failed');
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  };

  const searchedOnline = onlineFor === query.trim() && onlineFor !== '';

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="e.g. rice, chicken, greek yogurt"
          placeholderTextColor={colors.textFaint}
          returnKeyType="search"
          onSubmitEditing={runOnline}
          autoFocus
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.searchBtn} onPress={runOnline} activeOpacity={0.85}>
          <Text style={styles.searchBtnText}>Search</Text>
        </TouchableOpacity>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <FlatList
        data={results}
        keyExtractor={item => `${item.source}_${item.id}`}
        contentContainerStyle={[styles.list, { paddingBottom: bottomPadding }]}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          loading ? null : (
            <Text style={styles.empty}>
              {query.trim().length === 0
                ? 'Type a food. Common foods show up instantly; press Search for branded products.'
                : searchedOnline
                ? 'No foods found. Try a simpler name.'
                : 'No common foods match. Press Search to look up branded products.'}
            </Text>
          )
        }
        ListFooterComponent={
          loading ? (
            <ActivityIndicator color={colors.pink} style={{ marginTop: 16 }} />
          ) : common.length > 0 && !searchedOnline ? (
            <TouchableOpacity onPress={runOnline} style={styles.moreBtn}>
              <Text style={styles.moreText}>Search branded products for “{query.trim()}” →</Text>
            </TouchableOpacity>
          ) : null
        }
        renderItem={({ item, index }) => {
          const active = selectedId === item.id;
          const firstOnline = item.source === 'off' && (index === 0 || results[index - 1].source !== 'off');
          return (
            <>
              {firstOnline && <Text style={styles.sectionLabel}>Branded products · Open Food Facts</Text>}
              {index === 0 && item.source === 'common' && <Text style={styles.sectionLabel}>Common foods</Text>}
              <TouchableOpacity
                style={[styles.row, active && styles.rowActive]}
                onPress={() => onSelect(item)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
                  {!!item.brand && <Text style={styles.brand} numberOfLines={1}>{item.brand}</Text>}
                  {(item.proteinPer100g !== undefined || item.carbsPer100g !== undefined || item.fatPer100g !== undefined) && (
                    <Text style={styles.macros}>
                      P {fmt(item.proteinPer100g)} · C {fmt(item.carbsPer100g)} · F {fmt(item.fatPer100g)} g
                    </Text>
                  )}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.kcal}>{item.kcalPer100g}</Text>
                  <Text style={styles.per}>kcal/100g</Text>
                </View>
              </TouchableOpacity>
            </>
          );
        }}
      />
    </View>
  );
}

const fmt = (n?: number) => (n === undefined ? '–' : n < 10 ? n.toFixed(1) : Math.round(n).toString());

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  searchInput: {
    flex: 1,
    backgroundColor: colors.input,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: colors.text,
    fontSize: 15,
  },
  searchBtn: { backgroundColor: colors.purple, borderRadius: radius.sm, paddingHorizontal: 16, justifyContent: 'center' },
  searchBtnText: { color: '#000', fontWeight: '800' },
  error: { color: colors.danger, paddingHorizontal: 16, marginTop: 12 },
  list: { padding: 16, gap: 8 },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: 32, paddingHorizontal: 16, lineHeight: 20 },
  sectionLabel: {
    color: colors.textFaint,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 12,
  },
  rowActive: { borderColor: colors.pink, backgroundColor: colors.pinkSoft },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  brand: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  macros: { color: colors.textFaint, fontSize: 11, marginTop: 4 },
  kcal: { color: colors.pink, fontSize: 17, fontWeight: '800' },
  per: { color: colors.textFaint, fontSize: 10 },
  moreBtn: { paddingVertical: 14, alignItems: 'center' },
  moreText: { color: colors.purple, fontWeight: '700', fontSize: 13 },
});
