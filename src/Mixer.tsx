import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { hexToHsv, type HSV, hsvToHex, withHue } from './color';
import { REGULAR, SAGE, WHITE } from './theme';

const STEPS = Array.from({ length: 24 }, (_, i) => i / 23);

/** Three sliders that make any color. */
export function Mixer({ color, disabled, onChange }: { color: string; disabled: boolean; onChange: (color: string) => void }) {
  // Grays have no hue of their own, so the sliders' places are kept as long as they still make this color.
  const [kept, setKept] = useState(() => hexToHsv(color));
  const hsv = hsvToHex(kept) === color ? kept : hexToHsv(color);

  function change(next: HSV) {
    setKept(next);
    onChange(hsvToHex(next));
  }

  const { h, s, v } = hsv;
  const rows = [
    { label: 'Color', value: h / 360, at: (n: number) => ({ h: n * 360, s: 0.85, v: 0.9 }), set: (n: number) => withHue(hsv, n * 360) },
    { label: 'Strength', value: s, at: (n: number) => ({ h, s: n, v: Math.max(v, 0.3) }), set: (n: number) => ({ h, s: n, v }) },
    { label: 'Light', value: v, at: (n: number) => ({ h, s, v: n }), set: (n: number) => ({ h, s, v: n }) },
  ];
  return (
    <View style={styles.rows}>
      {rows.map(({ label, value, at, set }) => (
        <View key={label} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <View style={styles.slot}>
            <View style={styles.bar}>
              {STEPS.map((n) => (
                <View key={n} style={{ flex: 1, backgroundColor: hsvToHex(at(n)) }} />
              ))}
            </View>
            <Slider
              style={styles.slider}
              value={value}
              step={0.01}
              onValueChange={(n) => change(set(n))}
              disabled={disabled}
              tapToSeek
              minimumTrackTintColor="transparent"
              maximumTrackTintColor="transparent"
              thumbTintColor={WHITE}
              accessibilityLabel={`Border ${label.toLowerCase()}`}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { flex: 1 },
  row: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: REGULAR, fontSize: 15, color: SAGE, width: 70 },
  slot: { flex: 1, height: 40, justifyContent: 'center' },
  bar: { position: 'absolute', left: 2, right: 2, height: 10, borderRadius: 5, overflow: 'hidden', flexDirection: 'row' },
  slider: { height: 40 },
});
