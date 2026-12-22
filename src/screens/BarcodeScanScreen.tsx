// screens/BarcodeScanScreen.tsx
// Scan a product barcode (EAN/UPC) and look it up in Open Food Facts by number.
// No AI: the camera reads the digits, the database gives the nutrition.
// Then pick the amount + meal and log it.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { Camera, useCameraDevice, useCodeScanner } from 'react-native-vision-camera';
import { getProductByBarcode } from '../api/foodSearch';
import type { FoodResult } from '../api/foodSearch';
import { saveFoodLog, guessMealType } from '../utils/logStorage';
import type { MealType } from '../utils/logStorage';
import { FoodAmountPanel } from '../components/FoodAmountPanel';
import type { BarcodeScanNavigationProp, BarcodeScanRouteProp } from '../navigation/types';
import { colors, radius } from '../theme';

const { width: SCREEN_W } = Dimensions.get('window');
const WINDOW_W = Math.round(SCREEN_W * 0.78);
const WINDOW_H = Math.round(WINDOW_W * 0.55);

type Phase = 'scanning' | 'looking' | 'found' | 'notfound' | 'error';

export default function BarcodeScanScreen() {
  const navigation = useNavigation<BarcodeScanNavigationProp>();
  const route = useRoute<BarcodeScanRouteProp>();
  const isFocused = useIsFocused();
  const device = useCameraDevice('back');

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<Phase>('scanning');
  const [code, setCode] = useState('');
  const [product, setProduct] = useState<FoodResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [mealType, setMealType] = useState<MealType>(route.params?.mealType ?? guessMealType());
  const [saving, setSaving] = useState(false);

  // Guards against the scanner firing many times for the same barcode
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    Camera.requestCameraPermission().then(s => setHasPermission(s === 'granted'));
    return () => abortRef.current?.abort();
  }, []);

  const lookup = useCallback(async (value: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setCode(value);
    setPhase('looking');
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const p = await getProductByBarcode(value, ctrl.signal);
      if (p) {
        setProduct(p);
        setPhase('found');
      } else {
        setPhase('notfound');
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      setErrorMsg(e?.message ?? 'Lookup failed');
      setPhase('error');
    }
  }, []);

  const codeScanner = useCodeScanner({
    codeTypes: ['ean-13', 'ean-8', 'upc-a', 'upc-e'],
    onCodeScanned: codes => {
      const value = codes.find(c => c.value)?.value;
      if (value) lookup(value);
    },
  });

  const scanAgain = () => {
    busyRef.current = false;
    setProduct(null);
    setCode('');
    setPhase('scanning');
  };

  const handleAdd = async (grams: number, kcal: number) => {
    if (!product || saving) return;
    setSaving(true);
    try {
      const label = product.brand ? `${product.name} (${product.brand})` : product.name;
      await saveFoodLog({ name: `${label} · ${Math.round(grams)} g`, grams, calories: kcal }, mealType);
      navigation.goBack();
    } catch (e: any) {
      setSaving(false);
      Alert.alert('Could not save', String(e?.message ?? e));
    }
  };

  const header = (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Text style={styles.close}>✕</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Scan barcode</Text>
      <View style={{ width: 20 }} />
    </View>
  );

  if (hasPermission === false || (hasPermission && !device)) {
    return (
      <View style={[styles.root, styles.centered]}>
        {header}
        <Text style={styles.msg}>{hasPermission === false ? 'Camera permission required' : 'No camera found'}</Text>
      </View>
    );
  }

  const scanning = phase === 'scanning';

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" />

      {device && hasPermission && (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isFocused && scanning}
          codeScanner={codeScanner}
        />
      )}

      {header}

      {/* Scan window */}
      {scanning && (
        <View style={styles.windowWrap} pointerEvents="none">
          <View style={styles.window}>
            <View style={styles.laser} />
          </View>
          <Text style={styles.hint}>Point at the barcode on the package</Text>
        </View>
      )}

      {phase === 'looking' && (
        <View style={styles.statusCard}>
          <ActivityIndicator color={colors.pink} />
          <Text style={styles.statusText}>Looking up {code}…</Text>
        </View>
      )}

      {(phase === 'notfound' || phase === 'error') && (
        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>
            {phase === 'notfound' ? 'Product not found' : 'Lookup failed'}
          </Text>
          <Text style={styles.statusText}>
            {phase === 'notfound'
              ? `Barcode ${code} isn't in Open Food Facts yet, or has no calorie data.`
              : errorMsg}
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionBtn} onPress={scanAgain}>
              <Text style={styles.actionText}>Scan again</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => navigation.replace('FoodSearch', { mealType })}
            >
              <Text style={styles.actionText}>Search by name</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Manual entry for damaged / hard-to-read barcodes */}
      {scanning && (
        <View style={styles.manual}>
          {manualOpen ? (
            <View style={styles.manualRow}>
              <TextInput
                style={styles.manualInput}
                value={manualCode}
                onChangeText={t => setManualCode(t.replace(/\D/g, ''))}
                placeholder="Barcode number"
                placeholderTextColor={colors.textFaint}
                keyboardType="number-pad"
                maxLength={14}
                autoFocus
                onSubmitEditing={() => manualCode.length >= 8 && lookup(manualCode)}
              />
              <TouchableOpacity
                style={[styles.manualBtn, manualCode.length < 8 && { opacity: 0.5 }]}
                disabled={manualCode.length < 8}
                onPress={() => lookup(manualCode)}
              >
                <Text style={styles.manualBtnText}>Look up</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={() => setManualOpen(true)}>
              <Text style={styles.manualLink}>Can't scan it? Type the number</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {phase === 'found' && product && (
        <View style={styles.panelWrap}>
          <TouchableOpacity onPress={scanAgain} style={styles.rescan}>
            <Text style={styles.rescanText}>↺ Scan a different product</Text>
          </TouchableOpacity>
          <FoodAmountPanel
            food={product}
            mealType={mealType}
            onMealTypeChange={setMealType}
            busy={saving}
            onConfirm={handleAdd}
          />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  centered: { alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 12,
    width: '100%',
  },
  close: { color: '#fff', fontSize: 20 },
  title: { color: '#fff', fontSize: 17, fontWeight: '800' },
  msg: { color: colors.textMuted, marginTop: 40 },

  windowWrap: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  window: {
    width: WINDOW_W,
    height: WINDOW_H,
    borderWidth: 2,
    borderColor: colors.pink,
    borderRadius: 16,
    justifyContent: 'center',
    backgroundColor: 'rgba(244,114,182,0.06)',
  },
  laser: { height: 2, marginHorizontal: 14, backgroundColor: colors.pink, opacity: 0.8 },
  hint: {
    marginTop: 16,
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },

  statusCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 40,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    gap: 8,
    alignItems: 'center',
  },
  statusTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  statusText: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  actionBtn: { backgroundColor: colors.purpleSoft, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 10 },
  actionText: { color: colors.purple, fontWeight: '700' },

  manual: { position: 'absolute', left: 16, right: 16, bottom: 40, alignItems: 'center' },
  manualLink: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  manualRow: { flexDirection: 'row', gap: 8, width: '100%' },
  manualInput: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: colors.text,
    fontSize: 16,
    letterSpacing: 1,
  },
  manualBtn: { backgroundColor: colors.pink, borderRadius: radius.sm, paddingHorizontal: 16, justifyContent: 'center' },
  manualBtnText: { color: '#000', fontWeight: '800' },

  panelWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  rescan: { alignSelf: 'center', marginBottom: 10 },
  rescanText: {
    color: '#fff',
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
