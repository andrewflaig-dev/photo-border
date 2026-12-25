import type { SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image, PixelRatio, StyleSheet, Text, View } from 'react-native';

import type { Film } from './films';
import { fitOnPaper, fitScale, type Paper, type Size } from './geometry';
import { loadPhoto } from './loadPhoto';
import { makePreview } from './makePrint';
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

/**
 * A white-bordered print. It is an ordinary picture made the same way as the saved file, and the
 * photo's place on the paper stays gray until the picture is there, so it can't end up blank.
 */
export function Print({ preview: { image, failed }, shape, paper, border, film, box, label }: Props) {
  const scale = fitScale(paper, box);
  const [shown, setShown] = useState<{ image: SkImage; uri: string; paper: Paper; border: number; scale: number } | null>(null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (!image) return;
    // Waits a moment, so the button that was tapped responds before the drawing starts.
    const timer = setTimeout(() => {
      try {
        // Two pixels per point looks sharp and draws about twice as fast as three.
        const uri = makePreview(image, paper, border, film, scale, Math.min(PixelRatio.get(), 2));
        setShown({ image, uri, paper, border, scale });
        setBroken(false);
      } catch (error) {
        console.warn('Could not draw the preview', error);
        setBroken(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [image, paper, border, film, scale]);

  // Until the new picture is ready, the last one of the same photo stays up at its own size.
  const current = shown && shown.image === image ? shown : null;
  const at = current ?? { paper, border, scale };
  const width = Math.round(at.paper.width * at.scale);
  const height = Math.round(at.paper.height * at.scale);
  const place = shape.width > 0 && shape.height > 0 ? fitOnPaper(shape, at.paper, at.border) : null;
  const unavailable = failed || (broken && !current);
  return (
    <View accessible={!!label} accessibilityRole="image" accessibilityLabel={label} style={[styles.paper, { width, height }]}>
      {place && !unavailable && (
        <View
          style={[
            styles.waiting,
            { left: place.x * at.scale, top: place.y * at.scale, width: place.width * at.scale, height: place.height * at.scale },
          ]}
        />
      )}
      {unavailable && label && <Text style={styles.failed}>This photo can’t be opened</Text>}
      {current && <Image source={{ uri: current.uri }} style={{ width, height }} fadeDuration={0} />}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: 'white', justifyContent: 'center' },
  waiting: { position: 'absolute', backgroundColor: '#dfe2db' },
  failed: { fontFamily: REGULAR, fontSize: 17, color: SPRUCE, textAlign: 'center' },
});
