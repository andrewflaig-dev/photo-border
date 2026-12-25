import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

/** Fills the free space and hands its child the largest square that fits. */
export function Stage({ children }: { children: (size: number) => ReactNode }) {
  const [size, setSize] = useState(0);
  return (
    <View
      style={styles.stage}
      onLayout={({ nativeEvent: { layout } }) => setSize(Math.floor(Math.min(layout.width - 40, layout.height - 16, 640)))}>
      {size > 0 && children(size)}
    </View>
  );
}

const styles = StyleSheet.create({ stage: { flex: 1, alignItems: 'center', justifyContent: 'center' } });
