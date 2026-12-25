import { Canvas, createPicture, Picture, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { drawPrint } from './drawPrint';
import type { Film } from './films';
import { fitOnPaper, fitScale, type Paper, type Size } from './geometry';
import { loadPhoto } from './loadPhoto';
import { REGULAR, SPRUCE } from './theme';

type Preview = { image: SkImage | null; failed: boolean };

// The last few previews are kept, so going back to a photo is instant.
const KEEP = 8;
const recent = new Map<string, SkImage>();

function remember(uri: string, image: SkImage) {
  recent.delete(uri);
  recent.set(uri, image);
  if (recent.size > KEEP) recent.delete(recent.keys().next().value!);
}

/** Loads a screen-sized copy of a photo for previews. */
export function usePreview(uri: string | undefined): Preview {
  const [loaded, setLoaded] = useState<{ uri: string; image: SkImage | null } | null>(null);
  useEffect(() => {
    if (!uri) return;
    const known = recent.get(uri);
    if (known) {
      remember(uri, known);
      setLoaded({ uri, image: known });
      return;
    }
    let active = true;
    loadPhoto(uri, 1080)
      .then((image) => {
        remember(uri, image);
        if (active) setLoaded({ uri, image });
      })
      .catch((error) => {
        console.warn('Preview failed', error);
        if (active) setLoaded({ uri, image: null });
      });
    return () => {
      active = false;
    };
  }, [uri]);

  const current = loaded && loaded.uri === uri ? loaded : null;
  const image = current?.image ?? (uri && recent.get(uri)) ?? null;
  return { image: image || null, failed: !!current && !image };
}

type Props = {
  preview: Preview;
  /** The photo's own size, which marks its place on the paper while it loads. */
  shape: Size;
  paper: Paper;
  border: number;
  film: Film | null;
  /** The space to fill. The print is as large as fits in it. */
  box: Size;
  label?: string;
};

/** A white-bordered print. The photo fades in on the paper once it has loaded. */
export function Print({ preview: { image, failed }, shape, paper, border, film, box, label }: Props) {
  const scale = fitScale(paper, box);
  const width = Math.round(paper.width * scale);
  const height = Math.round(paper.height * scale);
  const picture = useMemo(
    () => image && createPicture((canvas) => drawPrint(canvas, image, paper, border, film, scale), { width, height }),
    [image, paper, border, film, scale, width, height]
  );

  const opacity = useRef(new Animated.Value(image ? 1 : 0)).current;
  const loaded = !!image;
  useEffect(() => {
    if (!loaded) {
      opacity.setValue(0);
      return;
    }
    const fade = Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [loaded, opacity]);

  const place = shape.width > 0 && shape.height > 0 ? fitOnPaper(shape, paper, border) : null;
  return (
    <View accessible={!!label} accessibilityRole="image" accessibilityLabel={label} style={[styles.paper, { width, height }]}>
      {place && !loaded && (
        <View
          style={[
            styles.waiting,
            { left: place.x * scale, top: place.y * scale, width: place.width * scale, height: place.height * scale },
          ]}
        />
      )}
      {failed && label && <Text style={styles.failed}>This photo can’t be opened</Text>}
      {picture && (
        <Animated.View style={{ opacity }}>
          <Canvas style={{ width, height }} pointerEvents="none">
            <Picture picture={picture} />
          </Canvas>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: 'white', justifyContent: 'center' },
  waiting: { position: 'absolute', backgroundColor: '#dfe2db' },
  failed: { fontFamily: REGULAR, fontSize: 17, color: SPRUCE, textAlign: 'center' },
});
