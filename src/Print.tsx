import { Canvas, createPicture, Picture, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { drawPrint } from './drawPrint';
import { loadPhoto } from './loadPhoto';
import type { Look } from './looks';

/** Loads a screen-sized copy of a photo for previews. */
export function usePreview(uri: string | undefined): SkImage | null {
  const [loaded, setLoaded] = useState<{ uri: string; image: SkImage } | null>(null);
  useEffect(() => {
    if (!uri) return;
    let active = true;
    loadPhoto(uri, 1080)
      .then((image) => active && setLoaded({ uri, image }))
      .catch((error) => console.warn('Preview failed', error));
    return () => {
      active = false;
    };
  }, [uri]);
  return loaded && loaded.uri === uri ? loaded.image : null;
}

export function Print(props: { photo: SkImage | null; border: number; look: Look; size: number; label?: string }) {
  const { photo, border, look, size, label } = props;
  const picture = useMemo(
    () => photo && createPicture((canvas) => drawPrint(canvas, photo, border, look, size), { width: size, height: size }),
    [photo, border, look, size]
  );
  return (
    <View accessible={!!label} accessibilityRole="image" accessibilityLabel={label} style={[styles.paper, { width: size, height: size }]}>
      {picture && (
        <Canvas style={{ width: size, height: size }} pointerEvents="none">
          <Picture picture={picture} />
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ paper: { backgroundColor: 'white' } });
