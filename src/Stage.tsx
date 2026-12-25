import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Size } from './geometry';

/** Takes up the free space and tells its child how much there is, with a margin around it. */
export function Stage({ children, minHeight }: { children: (box: Size) => ReactNode; minHeight?: number }) {
  const [box, setBox] = useState<Size>({ width: 0, height: 0 });
  return (
    <View
      style={[styles.stage, { minHeight }]}
      onLayout={({ nativeEvent: { layout } }) => setBox({ width: Math.floor(Math.min(layout.width - 40, 640)), height: Math.floor(Math.min(layout.height - 16, 800)) })}>
      {box.width > 0 && box.height > 0 && children(box)}
    </View>
  );
}

const styles = StyleSheet.create({ stage: { flex: 1, alignItems: 'center', justifyContent: 'center' } });
