import { useEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';

import { colorAt, type Pixels, p3ToStandard, rgbToHex } from './color';
import type { Film } from './films';
import type { Size } from './geometry';
import type { LoadedPhoto } from './loadPhoto';
import { readPixels } from './makePrint';

const LOUPE = 64;

type Props = { photo: LoadedPhoto; film: Film | null; size: Size; onPick: (color: string) => void };

/** Covers the photo. Touching or dragging picks the color under the finger, as it looks with the filter. */
export function Eyedropper({ photo, film, size, onPick }: Props) {
  const pixels = useRef<Pixels | null>(null);
  const [touch, setTouch] = useState<{ x: number; y: number; color: string } | null>(null);

  useEffect(() => {
    try {
      pixels.current = readPixels(photo, film);
    } catch (error) {
      console.warn('Could not read the colors', error);
    }
    return () => {
      pixels.current = null;
    };
  }, [photo, film]);

  function pick({ nativeEvent: { locationX, locationY } }: GestureResponderEvent) {
    if (!pixels.current) return;
    const x = Math.min(size.width, Math.max(0, locationX));
    const y = Math.min(size.height, Math.max(0, locationY));
    const found = colorAt(pixels.current, x / size.width, y / size.height);
    const color = rgbToHex(photo.wide ? p3ToStandard(found) : found);
    setTouch({ x, y, color });
    onPick(color);
  }
  const letGo = () => setTouch(null);

  return (
    <View
      style={StyleSheet.absoluteFill}
      testID="eyedropper"
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={pick}
      onResponderMove={pick}
      onResponderRelease={letGo}
      onResponderTerminate={letGo}>
      {touch && (
        // Above the finger, so the color isn't hidden under it.
        <View pointerEvents="none" style={[styles.loupe, { left: touch.x - LOUPE / 2, top: Math.max(-48, touch.y - LOUPE - 36), backgroundColor: touch.color }]} />
      )}
      {touch && <View pointerEvents="none" style={[styles.point, { left: touch.x - 7, top: touch.y - 7 }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  loupe: { position: 'absolute', width: LOUPE, height: LOUPE, borderRadius: LOUPE / 2, borderWidth: 4, borderColor: 'white', boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.4)' },
  point: { position: 'absolute', width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: 'white', boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.4)' },
});
