// components/WeightChart.tsx
// Line chart of logged weights with a dashed goal line.
// Each segment is coloured by direction: toward the goal (pink) or away (amber),
// so ups and downs are easy to see.

import React, { useState } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent } from 'react-native';
import Svg, { Line, Circle, Text as SvgText } from 'react-native-svg';
import type { WeightEntry } from '../utils/weightLog';
import { colors } from '../theme';

interface Props {
  entries: WeightEntry[];     // oldest → newest
  goalKg?: number;
  direction: 'lose' | 'gain' | 'maintain';
}

const HEIGHT = 170;
const PAD = { top: 14, bottom: 22, left: 34, right: 12 };

export function WeightChart({ entries, goalKg, direction }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (entries.length === 0) {
    return <Text style={styles.empty}>Log your weight to start the chart.</Text>;
  }

  const shown = entries.slice(-60); // last 60 entries keeps it readable
  const values = shown.map(e => e.kg);
  if (goalKg) values.push(goalKg);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max - min < 2) { min -= 1; max += 1; }
  const pad = (max - min) * 0.1;
  min -= pad; max += pad;

  const plotW = Math.max(width - PAD.left - PAD.right, 1);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const t0 = shown[0].timestamp;
  const t1 = shown[shown.length - 1].timestamp;
  const span = Math.max(t1 - t0, 1);

  const x = (t: number) => PAD.left + (shown.length === 1 ? plotW / 2 : ((t - t0) / span) * plotW);
  const y = (kg: number) => PAD.top + (1 - (kg - min) / (max - min)) * plotH;

  const towardGoal = (from: number, to: number) => {
    if (direction === 'lose') return to <= from;
    if (direction === 'gain') return to >= from;
    // maintain: moving closer to the goal (or start) weight counts as good
    const target = goalKg ?? shown[0].kg;
    return Math.abs(to - target) <= Math.abs(from - target);
  };

  const ticks = [max - pad, (max + min) / 2, min + pad];
  const fmtDate = (ts: number) => new Date(ts).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

  return (
    <View onLayout={onLayout}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          {/* Y gridlines + labels */}
          {ticks.map((v, i) => (
            <React.Fragment key={i}>
              <Line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.06)" />
              <SvgText x={PAD.left - 6} y={y(v) + 4} fill={colors.textFaint} fontSize={10} textAnchor="end">
                {v.toFixed(0)}
              </SvgText>
            </React.Fragment>
          ))}

          {/* Goal line */}
          {goalKg && direction !== 'maintain' && (
            <>
              <Line
                x1={PAD.left} x2={width - PAD.right} y1={y(goalKg)} y2={y(goalKg)}
                stroke={colors.purple} strokeWidth={1.5} strokeDasharray="5,4"
              />
              <SvgText x={width - PAD.right} y={y(goalKg) - 5} fill={colors.purple} fontSize={10} textAnchor="end">
                goal {goalKg}
              </SvgText>
            </>
          )}

          {/* Segments coloured by direction */}
          {shown.slice(1).map((e, i) => {
            const prev = shown[i];
            return (
              <Line
                key={e.dateKey}
                x1={x(prev.timestamp)} y1={y(prev.kg)} x2={x(e.timestamp)} y2={y(e.kg)}
                stroke={towardGoal(prev.kg, e.kg) ? colors.pink : colors.warning}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            );
          })}

          {/* Points */}
          {shown.map((e, i) => (
            <Circle
              key={e.dateKey}
              cx={x(e.timestamp)} cy={y(e.kg)}
              r={i === shown.length - 1 ? 4.5 : 3}
              fill={i === shown.length - 1 ? colors.pink : colors.card}
              stroke={colors.pink}
              strokeWidth={1.5}
            />
          ))}

          {/* X labels: first + last date */}
          <SvgText x={PAD.left} y={HEIGHT - 6} fill={colors.textFaint} fontSize={10}>
            {fmtDate(t0)}
          </SvgText>
          {shown.length > 1 && (
            <SvgText x={width - PAD.right} y={HEIGHT - 6} fill={colors.textFaint} fontSize={10} textAnchor="end">
              {fmtDate(t1)}
            </SvgText>
          )}
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.textMuted, fontSize: 13, textAlign: 'center', paddingVertical: 24 },
});
