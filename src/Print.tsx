import { useEffect, useState } from 'react';
import { Image, PixelRatio, StyleSheet, Text, View } from 'react-native';

import { Eyedropper } from './Eyedropper';
import type { Film } from './films';
import { fitOnPaper, fitScale, type Paper, type Size } from './geometry';
import { type LoadedPhoto, loadPhoto } from './loadPhoto';
import { makePreview } from './makePrint';
import { REGULAR, SPRUCE } from './theme';

type Preview = { photo: LoadedPhoto | null; failed: boolean };

// The last few previews are kept, so going back to a photo is instant.
const KEEP = 8;
const recent = new Map<string, LoadedPhoto>();

function remember(uri: string, photo: LoadedPhoto) {
  recent.delete(uri);
  recent.set(uri, photo);
  if (recent.size > KEEP) recent.delete(recent.keys().next().value!);
}

/** Loads a screen-sized copy of a photo for previews. */
export function usePreview(uri: string | undefined): Preview {
  const [loaded, setLoaded] = useState<{ uri: string; photo: LoadedPhoto | null } | null>(null);
  useEffect(() => {
    if (!uri) return;
    const known = recent.get(uri);
    if (known) {
      remember(uri, known);
      setLoaded({ uri, photo: known });
      return;
    }
    let active = true;
    loadPhoto(uri, 1080, () => active)
      .then((photo) => {
        remember(uri, photo);
        if (active) setLoaded({ uri, photo });
      })
      .catch((error) => {
        if (!active) return;
        console.warn('Preview failed', error);
        setLoaded({ uri, photo: null });
      });
    return () => {
      active = false;
    };
  }, [uri]);

  const current = loaded && loaded.uri === uri ? loaded : null;
  const photo = current?.photo ?? (uri && recent.get(uri)) ?? null;
  return { photo: photo || null, failed: !!current && !photo };
}

type Props = {
  preview: Preview;
  /** The photo's own size, which marks its place on the paper while it loads. */
  shape: Size;
  paper: Paper;
  border: number;
  color: string;
  film: Film | null;
  /** The space to fill. The print is as large as fits in it. */
  box: Size;
  label?: string;
  /** Turns on the eyedropper, and gets each color it picks. */
  onPick?: (color: string) => void;
};

/**
 * A print with its border. It is an ordinary picture made the same way as the saved file, and the
 * photo's place on the paper stays gray until the picture is there, so it can't end up blank.
 */
export function Print({ preview: { photo, failed }, shape, paper, border, color, film, box, label, onPick }: Props) {
  const scale = fitScale(paper, box);
  const [shown, setShown] = useState<{ photo: LoadedPhoto; uri: string; paper: Paper; border: number; color: string; scale: number } | null>(null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (!photo) return;
    // Waits a moment, so the button that was tapped responds before the drawing starts. A new border
    // or color already shows (see below), so it waits until the finger has paused.
    const onlyBorder = shown?.photo === photo && shown.paper === paper && shown.scale === scale && (shown.border !== border || shown.color !== color);
    const timer = setTimeout(() => {
      try {
        // Two pixels per point looks sharp and draws about twice as fast as three.
        const uri = makePreview(photo, paper, border, color, film, scale, Math.min(PixelRatio.get(), 2));
        setShown({ photo, uri, paper, border, color, scale });
        setBroken(false);
      } catch (error) {
        console.warn('Could not draw the preview', error);
        setBroken(true);
      }
    }, onlyBorder ? 120 : 0);
    return () => clearTimeout(timer);
  }, [photo, paper, border, color, film, scale]);

  // Until the new picture is ready, the last one of the same photo stays up on its own paper, with
  // the photo part resized to fit the new border.
  const current = shown && shown.photo === photo ? shown : null;
  const at = current ?? { paper, scale };
  const width = Math.round(at.paper.width * at.scale);
  const height = Math.round(at.paper.height * at.scale);
  const size = photo ? { width: photo.image.width(), height: photo.image.height() } : shape;
  const place = size.width > 0 && size.height > 0 ? fitOnPaper(size, at.paper, border) : null;
  const drawn = current && fitOnPaper(size, current.paper, current.border);
  const resize = place && drawn ? place.width / drawn.width : 1;
  const unavailable = failed || (broken && !current);
  return (
    <View accessible={!!label} accessibilityRole="image" accessibilityLabel={label} style={[styles.paper, { width, height, backgroundColor: unavailable ? 'white' : color }]}>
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
      {onPick && photo && place && !unavailable && (
        <View style={{ position: 'absolute', left: place.x * at.scale, top: place.y * at.scale, width: place.width * at.scale, height: place.height * at.scale }}>
          <Eyedropper photo={photo} film={film} size={{ width: place.width * at.scale, height: place.height * at.scale }} onPick={onPick} />
        </View>
      )}
      {unavailable && label && <Text style={styles.failed}>This photo can’t be opened</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { justifyContent: 'center' },
  photo: { position: 'absolute', overflow: 'hidden', backgroundColor: '#dfe2db' },
  failed: { fontFamily: REGULAR, fontSize: 17, color: SPRUCE, textAlign: 'center' },
});
