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
    // Waits a moment, so the button that was tapped responds before the drawing starts. A new border
    // already shows (see below), so it waits until the slider has paused.
    const onlyBorder = shown?.image === image && shown.paper === paper && shown.scale === scale && shown.border !== border;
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
    }, onlyBorder ? 120 : 0);
    return () => clearTimeout(timer);
  }, [image, paper, border, film, scale]);

  // Until the new picture is ready, the last one of the same photo stays up on its own paper, with
  // the photo part resized to fit the new border.
  const current = shown && shown.image === image ? shown : null;
  const at = current ?? { paper, scale };
  const width = Math.round(at.paper.width * at.scale);
  const height = Math.round(at.paper.height * at.scale);
  const photo = image ? { width: image.width(), height: image.height() } : shape;
  const place = photo.width > 0 && photo.height > 0 ? fitOnPaper(photo, at.paper, border) : null;
  const drawn = current && fitOnPaper(photo, current.paper, current.border);
  const resize = place && drawn ? place.width / drawn.width : 1;
  const unavailable = failed || (broken && !current);
  return (
    <View accessible={!!label} accessibilityRole="image" accessibilityLabel={label} style={[styles.paper, { width, height }]}>
      {place && !unavailable && (
        <View
          style={[
            styles.photo,
            { left: place.x * at.scale, top: place.y * at.scale, width: place.width * at.scale, height: place.height * at.scale },
          ]}>
          {current && drawn && (
            <Image
              source={{ uri: current.uri }}
              fadeDuration={0}
              style={{
                position: 'absolute',
                left: -drawn.x * at.scale * resize,
                top: -drawn.y * at.scale * resize,
                width: width * resize,
                height: height * resize,
              }}
            />
          )}
        </View>
      )}
      {unavailable && label && <Text style={styles.failed}>This photo can’t be opened</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: 'white', justifyContent: 'center' },
  photo: { position: 'absolute', overflow: 'hidden', backgroundColor: '#dfe2db' },
  failed: { fontFamily: REGULAR, fontSize: 17, color: SPRUCE, textAlign: 'center' },
});
