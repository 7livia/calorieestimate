// screens/ProfileScreen.tsx
// Profile tab: user stats + goal, and what they work out to:
//   progress bar (starting → goal weight), BMI, daily calorie target,
//   estimated time until goal weight.
// Weight log: log weight over time, chart against the goal, see ups and downs.
//   Logging updates the current weight, so progress/BMI/ETA follow it.
// Stats update live while typing; Save stores the profile. The daily target
// is used by the ring on Home and the goal line on History.

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  loadProfile,
  saveProfile,
  calcBmi,
  bmiCategory,
  calcDailyGoal,
  calcTdee,
  calcProgress,
  calcWeeksToGoal,
  ACTIVITY_OPTIONS,
} from '../utils/profile';
import type { Profile, Sex, Goal, Activity } from '../utils/profile';
import { colors, radius } from '../theme';
import { getWeights, logWeight, deleteWeight, changeOver } from '../utils/weightLog';
import type { WeightEntry } from '../utils/weightLog';
import { WeightChart } from '../components/WeightChart';
import { loadDemoData, clearAllData } from '../dev/demoData';

// Form keeps numbers as strings so fields can be empty while typing
interface Draft {
  sex: Sex;
  age: string;
  heightCm: string;
  weightKg: string;
  bodyFatPct: string;
  goal: Goal;
  startWeightKg: string;
  goalWeightKg: string;
  activity: Activity;
}

const EMPTY: Draft = {
  sex: 'female',
  age: '',
  heightCm: '',
  weightKg: '',
  bodyFatPct: '',
  goal: 'lose',
  startWeightKg: '',
  goalWeightKg: '',
  activity: 'light',
};

const num = (s: string) => parseFloat(s.replace(',', '.'));
const str = (n?: number) => (n === undefined || n === null ? '' : String(n));

/** Returns a valid Profile, or the first validation problem as a string. */
function toProfile(d: Draft): Profile | string {
  const age = num(d.age);
  const heightCm = num(d.heightCm);
  const weightKg = num(d.weightKg);
  const bf = d.bodyFatPct.trim() ? num(d.bodyFatPct) : undefined;
  const startWeightKg = d.startWeightKg.trim() ? num(d.startWeightKg) : weightKg;
  const goalWeightKg = d.goal === 'maintain' && !d.goalWeightKg.trim() ? weightKg : num(d.goalWeightKg);

  if (!(age >= 13 && age <= 100)) return 'Age should be between 13 and 100';
  if (!(heightCm >= 100 && heightCm <= 250)) return 'Height should be in cm (100–250)';
  if (!(weightKg >= 30 && weightKg <= 300)) return 'Weight should be in kg (30–300)';
  if (bf !== undefined && !(bf >= 3 && bf <= 60)) return 'Body fat % should be 3–60, or leave it empty';
  if (!(startWeightKg >= 30 && startWeightKg <= 300)) return 'Starting weight should be in kg (30–300)';
  if (!(goalWeightKg >= 30 && goalWeightKg <= 300)) return 'Goal weight should be in kg (30–300)';
  if (d.goal === 'lose' && goalWeightKg >= startWeightKg) return 'For "Lose", goal weight should be below starting weight';
  if (d.goal === 'gain' && goalWeightKg <= startWeightKg) return 'For "Gain", goal weight should be above starting weight';

  return {
    sex: d.sex,
    age,
    heightCm,
    weightKg,
    bodyFatPct: bf,
    goal: d.goal,
    startWeightKg,
    goalWeightKg,
    activity: d.activity,
  };
}

export default function ProfileScreen() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [dirty, setDirty] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [weights, setWeights] = useState<WeightEntry[]>([]);

  const reload = useCallback(() => {
      getWeights().then(setWeights);
      loadProfile().then(p => {
        if (!p) {
          setDraft(EMPTY);
          setHasSaved(false);
          setDirty(false);
          return;
        }
        setHasSaved(true);
        setDirty(false);
        setDraft({
          sex: p.sex,
          age: str(p.age),
          heightCm: str(p.heightCm),
          weightKg: str(p.weightKg),
          bodyFatPct: str(p.bodyFatPct),
          goal: p.goal,
          startWeightKg: str(p.startWeightKg),
          goalWeightKg: str(p.goalWeightKg),
          activity: p.activity,
        });
      });
  }, []);

  useFocusEffect(reload);

  // Dev builds only
  const handleDemo = (kind: 'load' | 'clear') => {
    Alert.alert(
      kind === 'load' ? 'Load demo data?' : 'Clear all data?',
      'This replaces all meals, weight entries and your profile.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: kind === 'load' ? 'Load' : 'Clear',
          style: 'destructive',
          onPress: async () => {
            await (kind === 'load' ? loadDemoData() : clearAllData());
            reload();
          },
        },
      ]
    );
  };

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft(d => ({ ...d, [key]: value }));
    setDirty(true);
  };

  const parsed = useMemo(() => toProfile(draft), [draft]);
  const profile = typeof parsed === 'string' ? null : parsed;

  const handleSave = async () => {
    if (typeof parsed === 'string') {
      Alert.alert('Check your details', parsed);
      return;
    }
    await saveProfile(parsed);
    // First save: start the weight log with today's weight
    if (weights.length === 0) setWeights(await logWeight(parsed.weightKg));
    setHasSaved(true);
    setDirty(false);
  };

  // Keep the saved profile's current weight in sync with the latest log entry
  const syncCurrentWeight = async (list: WeightEntry[]) => {
    const latest = list[list.length - 1];
    if (!latest) return;
    setDraft(d => ({ ...d, weightKg: str(latest.kg) }));
    const saved = await loadProfile();
    if (saved) await saveProfile({ ...saved, weightKg: latest.kg });
  };

  const handleLogWeight = async (kg: number) => {
    const list = await logWeight(kg);
    setWeights(list);
    await syncCurrentWeight(list);
  };

  const handleDeleteWeight = (e: WeightEntry) => {
    Alert.alert('Delete entry?', `${e.kg} kg on ${e.dateKey}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const list = await deleteWeight(e.dateKey);
          setWeights(list);
          await syncCurrentWeight(list);
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Profile</Text>

        {profile ? <StatsCard p={profile} /> : (
          <View style={styles.card}>
            <Text style={styles.hint}>
              Fill in your details below to get your BMI, a daily calorie target and an
              estimate of when you'll reach your goal weight.
            </Text>
          </View>
        )}

        {/* ── Weight log ── */}
        <Text style={styles.section}>Weight log</Text>
        <WeightCard
          entries={weights}
          goal={draft.goal}
          goalKg={profile?.goalWeightKg}
          startKg={profile?.startWeightKg}
          onLog={handleLogWeight}
          onDelete={handleDeleteWeight}
        />

        {/* ── Your details ── */}
        <Text style={styles.section}>Your details</Text>
        <View style={styles.card}>
          <Segmented
            options={[{ key: 'female', label: 'Female' }, { key: 'male', label: 'Male' }]}
            value={draft.sex}
            onChange={v => set('sex', v as Sex)}
          />
          <View style={styles.row}>
            <Field label="Age" value={draft.age} onChange={v => set('age', v)} suffix="yrs" />
            <Field label="Height" value={draft.heightCm} onChange={v => set('heightCm', v)} suffix="cm" />
          </View>
          <View style={styles.row}>
            <Field label="Current weight" value={draft.weightKg} onChange={v => set('weightKg', v)} suffix="kg" />
            <Field label="Body fat (optional)" value={draft.bodyFatPct} onChange={v => set('bodyFatPct', v)} suffix="%" />
          </View>
        </View>

        {/* ── Goal ── */}
        <Text style={styles.section}>Goal</Text>
        <View style={styles.card}>
          <Segmented
            options={[
              { key: 'lose', label: 'Lose' },
              { key: 'maintain', label: 'Maintain' },
              { key: 'gain', label: 'Gain' },
            ]}
            value={draft.goal}
            onChange={v => set('goal', v as Goal)}
          />
          <View style={styles.row}>
            <Field
              label="Starting weight"
              value={draft.startWeightKg}
              onChange={v => set('startWeightKg', v)}
              suffix="kg"
              placeholder={draft.weightKg || undefined}
            />
            <Field
              label="Goal weight"
              value={draft.goalWeightKg}
              onChange={v => set('goalWeightKg', v)}
              suffix="kg"
              placeholder={draft.goal === 'maintain' ? draft.weightKg || undefined : undefined}
            />
          </View>
          <Text style={styles.fieldLabel}>Activity level</Text>
          <View style={styles.wrapRow}>
            {ACTIVITY_OPTIONS.map(a => (
              <TouchableOpacity
                key={a.key}
                style={[styles.pill, draft.activity === a.key && styles.pillActive]}
                onPress={() => set('activity', a.key)}
              >
                <Text style={[styles.pillText, draft.activity === a.key && styles.pillTextActive]}>
                  {a.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, !dirty && hasSaved && styles.saveBtnDone]}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <Text style={[styles.saveText, !dirty && hasSaved && { color: colors.purple }]}>
            {!dirty && hasSaved ? 'Saved ✓' : 'Save profile'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          Estimates only (Mifflin-St Jeor, or Katch-McArdle when body fat is given). Not medical advice.
        </Text>

        {__DEV__ && (
          <View style={[styles.card, { marginTop: 8 }]}>
            <Text style={styles.fieldLabel}>Developer (debug builds only)</Text>
            <View style={styles.row}>
              <TouchableOpacity style={styles.devBtn} onPress={() => handleDemo('load')}>
                <Text style={styles.devBtnText}>🧪 Load demo data</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.devBtn} onPress={() => handleDemo('clear')}>
                <Text style={[styles.devBtnText, { color: colors.danger }]}>Clear all data</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Stats card ─────────────────────────────────────────────────

function StatsCard({ p }: { p: Profile }) {
  const bmi = calcBmi(p);
  const cat = bmiCategory(bmi);
  const goal = calcDailyGoal(p);
  const tdee = Math.round(calcTdee(p));
  const progress = calcProgress(p);
  const weeks = calcWeeksToGoal(p);
  const toGo = Math.abs(p.goalWeightKg - p.weightKg);

  let eta = '—';
  if (p.goal === 'maintain') eta = 'Maintaining';
  else if (weeks === 0) eta = 'Goal reached 🎉';
  else if (weeks !== null) {
    const date = new Date(Date.now() + weeks * 7 * 86400000);
    eta = `~${Math.ceil(weeks)} weeks · ${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
  }

  return (
    <View style={styles.card}>
      {p.goal !== 'maintain' && (
        <>
          <View style={styles.progressLabels}>
            <Text style={styles.progressEnd}>{p.startWeightKg} kg</Text>
            <Text style={styles.progressNow}>{p.weightKg} kg now</Text>
            <Text style={styles.progressEnd}>{p.goalWeightKg} kg</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <Text style={styles.progressSub}>
            {Math.round(progress * 100)}% there · {toGo.toFixed(1)} kg to go
          </Text>
        </>
      )}

      <View style={styles.statsGrid}>
        <Stat label="BMI" value={bmi.toFixed(1)} sub={cat.label} subColor={cat.color} />
        <Stat label="Daily target" value={`${goal.toLocaleString()}`} sub={`kcal · TDEE ${tdee.toLocaleString()}`} />
      </View>
      <View style={styles.statsGrid}>
        <Stat label="Time to goal" value={eta} wide />
      </View>
    </View>
  );
}

function Stat({ label, value, sub, subColor, wide }: {
  label: string; value: string; sub?: string; subColor?: string; wide?: boolean;
}) {
  return (
    <View style={[styles.stat, wide && { flex: 1 }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, wide && { fontSize: 18 }]}>{value}</Text>
      {sub ? <Text style={[styles.statSub, subColor ? { color: subColor } : null]}>{sub}</Text> : null}
    </View>
  );
}

// ─── Weight log card ────────────────────────────────────────────

function WeightCard({ entries, goal, goalKg, startKg, onLog, onDelete }: {
  entries: WeightEntry[];
  goal: Goal;
  goalKg?: number;
  startKg?: number;
  onLog: (kg: number) => void;
  onDelete: (e: WeightEntry) => void;
}) {
  const [input, setInput] = useState('');
  const latest = entries[entries.length - 1];

  const submit = () => {
    const kg = num(input);
    if (!(kg >= 30 && kg <= 300)) {
      Alert.alert('Check the weight', 'Enter your weight in kg (30–300).');
      return;
    }
    onLog(kg);
    setInput('');
  };

  // Is a change good for this goal? (maintain: smaller absolute change is fine)
  const good = (delta: number) =>
    goal === 'lose' ? delta <= 0 : goal === 'gain' ? delta >= 0 : Math.abs(delta) < 0.5;
  const fmtDelta = (d: number | null) => (d === null ? '—' : `${d > 0 ? '+' : ''}${d.toFixed(1)} kg`);
  const deltaColor = (d: number | null) =>
    d === null || d === 0 ? colors.textMuted : good(d) ? colors.pink : colors.warning;

  const week = changeOver(entries, 7);
  const month = changeOver(entries, 30);
  const total = latest && startKg ? Math.round((latest.kg - startKg) * 10) / 10 : null;

  // Newest first for the list, with change vs the previous entry
  const recent = entries
    .map((e, i) => ({ e, delta: i > 0 ? Math.round((e.kg - entries[i - 1].kg) * 10) / 10 : null }))
    .reverse()
    .slice(0, 10);

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.inputWrap, { flex: 1 }]}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            keyboardType="decimal-pad"
            placeholder={latest ? `Today's weight (last ${latest.kg})` : "Today's weight"}
            placeholderTextColor={colors.textFaint}
            onSubmitEditing={submit}
          />
          <Text style={styles.suffix}>kg</Text>
        </View>
        <TouchableOpacity style={styles.logBtn} onPress={submit} activeOpacity={0.85}>
          <Text style={styles.logBtnText}>Log</Text>
        </TouchableOpacity>
      </View>

      <WeightChart entries={entries} goalKg={goalKg} direction={goal} />

      {entries.length > 1 && (
        <View style={styles.statsGrid}>
          <MiniStat label="7 days" value={fmtDelta(week)} color={deltaColor(week)} />
          <MiniStat label="30 days" value={fmtDelta(month)} color={deltaColor(month)} />
          <MiniStat label="Since start" value={fmtDelta(total)} color={deltaColor(total)} />
        </View>
      )}

      {recent.length > 0 && (
        <View>
          {recent.map(({ e, delta }) => (
            <TouchableOpacity
              key={e.dateKey}
              style={styles.weightRow}
              onLongPress={() => onDelete(e)}
              delayLongPress={350}
              activeOpacity={0.7}
            >
              <Text style={styles.weightDate}>
                {new Date(e.timestamp).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })}
              </Text>
              <Text style={styles.weightKg}>{e.kg} kg</Text>
              <Text style={[styles.weightDelta, { color: deltaColor(delta) }]}>
                {delta === null ? '' : `${delta > 0 ? '▲' : delta < 0 ? '▼' : '•'} ${Math.abs(delta).toFixed(1)}`}
              </Text>
            </TouchableOpacity>
          ))}
          <Text style={styles.weightHint}>
            Pink = toward your goal · amber = away from it · long-press to delete
          </Text>
        </View>
      )}
    </View>
  );
}

function MiniStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.miniValue, { color }]}>{value}</Text>
    </View>
  );
}

// ─── Small form controls ────────────────────────────────────────

function Field({ label, value, onChange, suffix, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; suffix?: string; placeholder?: string;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputWrap}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          placeholder={placeholder ?? '—'}
          placeholderTextColor={colors.textFaint}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

function Segmented({ options, value, onChange }: {
  options: { key: string; label: string }[]; value: string; onChange: (k: string) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map(o => (
        <TouchableOpacity
          key={o.key}
          style={[styles.segmentItem, value === o.key && styles.segmentActive]}
          onPress={() => onChange(o.key)}
          activeOpacity={0.8}
        >
          <Text style={[styles.segmentText, value === o.key && styles.segmentTextActive]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 4 },
  section: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 6 },
  hint: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },

  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    gap: 12,
  },
  row: { flexDirection: 'row', gap: 10 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  fieldLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '600', paddingVertical: 10 },
  suffix: { color: colors.textFaint, fontSize: 13, fontWeight: '600' },

  segment: { flexDirection: 'row', backgroundColor: colors.input, borderRadius: radius.sm, padding: 3 },
  segmentItem: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 8 },
  segmentActive: { backgroundColor: colors.purple },
  segmentText: { color: colors.textMuted, fontWeight: '700', fontSize: 14 },
  segmentTextActive: { color: '#000' },

  pill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.input },
  pillActive: { backgroundColor: colors.pinkSoft, borderWidth: 1, borderColor: colors.pink },
  pillText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  pillTextActive: { color: colors.text },

  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressEnd: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  progressNow: { color: colors.pink, fontSize: 12, fontWeight: '700' },
  progressTrack: { height: 10, borderRadius: 5, backgroundColor: colors.input, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: colors.pink },
  progressSub: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },

  statsGrid: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.input, borderRadius: radius.sm, padding: 12, gap: 2 },
  statLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  statValue: { color: colors.text, fontSize: 24, fontWeight: '800' },
  statSub: { color: colors.textFaint, fontSize: 12, fontWeight: '600' },

  logBtn: { backgroundColor: colors.pink, borderRadius: radius.sm, paddingHorizontal: 18, justifyContent: 'center' },
  logBtnText: { color: '#000', fontWeight: '800', fontSize: 15 },
  miniValue: { fontSize: 16, fontWeight: '800' },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.cardBorder,
  },
  weightDate: { color: colors.textMuted, fontSize: 13, flex: 1 },
  weightKg: { color: colors.text, fontSize: 14, fontWeight: '700', width: 70, textAlign: 'right' },
  weightDelta: { fontSize: 13, fontWeight: '700', width: 60, textAlign: 'right' },
  weightHint: { color: colors.textFaint, fontSize: 11, textAlign: 'center', marginTop: 8 },

  devBtn: { flex: 1, backgroundColor: colors.input, borderRadius: radius.sm, paddingVertical: 11, alignItems: 'center' },
  devBtnText: { color: colors.text, fontWeight: '700', fontSize: 13 },

  saveBtn: { backgroundColor: colors.pink, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
  saveBtnDone: { backgroundColor: colors.purpleSoft },
  saveText: { color: '#000', fontSize: 16, fontWeight: '800' },
  disclaimer: { color: colors.textFaint, fontSize: 11, textAlign: 'center', lineHeight: 16 },
});
