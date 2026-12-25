import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_700Bold } from '@expo-google-fonts/libre-franklin/700Bold';
import { useFonts } from 'expo-font';
import * as ImagePicker from 'expo-image-picker';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { EDGE_PRINT, FilmStrip, Frame, MONO, WALL } from './src/FilmStrip';
import { makeSquare } from './src/makeSquare';
import { canSavePhotos, deleteTemp, savePhoto } from './src/savePhoto';

// Keep the launch screen up until the fonts are ready, so nothing flashes or jumps.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 250, fade: true });

type Photo = { id: string; uri: string; width: number; height: number };

const BORDERS = [
  { label: 'Thin', value: 0.03 },
  { label: 'Medium', value: 0.07 },
  { label: 'Thick', value: 0.12 },
];

const THUMB = { width: 72, height: 72 };
const SHAPE_ICON = { width: 20, height: 20 };

const plural = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

export default function App() {
  const [ready, fontError] = useFonts({ LibreFranklin_500Medium, LibreFranklin_700Bold });
  const open = ready || !!fontError;
  useEffect(() => {
    if (open) SplashScreen.hide();
  }, [open]);
  if (!open) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <PhotoBorder />
    </SafeAreaProvider>
  );
}

function PhotoBorder() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [border, setBorder] = useState(BORDERS[0].value);
  const [paper, setPaper] = useState(SQUARE);
  const [film, setFilm] = useState<Film | null>(null);
  const [opening, setOpening] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState('');

  const selectedIndex = Math.max(0, photos.findIndex((photo) => photo.id === selectedId));
  const selected = photos[selectedIndex];
  const preview = usePreview(selected?.uri);
  const saving = progress !== null;
  const busy = opening || saving;

  function removeSelected() {
    const next = photos[selectedIndex + 1] ?? photos[selectedIndex - 1];
    setPhotos(photos.filter((photo) => photo.id !== selected.id));
    setSelectedId(next?.id ?? '');
  }

  async function choosePhotos() {
    setMessage('');
    // The picker covers this until it closes. Photos stored in iCloud can then take a while to arrive.
    setOpening(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        orderedSelection: true,
        selectionLimit: 0,
        quality: 1,
      });
      if (result.canceled) return;
      const batch = Date.now();
      const added = result.assets.map((asset, i) => ({ id: `${batch}-${i}`, uri: asset.uri, width: asset.width, height: asset.height }));
      setPhotos((current) => [...current, ...added]);
      setSelectedId(added[0]?.id ?? selectedId);
    } catch {
      setMessage("Couldn't open your photos. Please try again.");
    } finally {
      setOpening(false);
    }
  }

  async function saveAll() {
    setProgress({ done: 0, total: photos.length });
    setMessage('');
    const failed: Photo[] = [];
    try {
      if (!(await canSavePhotos())) {
        setMessage('To save, allow this app to add photos in your phone’s Settings.');
        return;
      }
      // One at a time, so a big selection doesn't run the phone out of memory.
      for (const [i, photo] of photos.entries()) {
        setMessage(`Developing ${i + 1} of ${photos.length}…`);
        try {
          const bytes = await makePrint(photo.uri, paper, border, film);
          await savePhoto(bytes, `photo-border-${photo.id}.jpg`);
        } catch (error) {
          console.warn('Photo failed', error);
          failed.push(photo);
        }
        setProgress({ done: i + 1, total: photos.length });
      }
      const saved = photos.length - failed.length;
      setPhotos(failed);
      setMessage(
        failed.length
          ? `Saved ${plural(saved)}. ${plural(failed.length)} didn’t save and can be retried.`
          : `Saved ${plural(saved)} to your library.`
      );
    } catch (error) {
      console.warn('Saving failed', error);
      setMessage("Couldn't save. Please try again.");
    } finally {
      setProgress(null);
    }
  }

  const footer = (
    <View style={styles.footer}>
      {message !== '' && (
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
      {progress ? (
        <SavingBar {...progress} />
      ) : (
        <Pressable
          onPress={selected ? saveAll : choosePhotos}
          disabled={busy}
          accessibilityRole="button"
          accessibilityState={{ busy: opening }}
          style={({ pressed }) => [styles.button, (pressed || busy) && styles.buttonPressed]}>
          {opening && <ActivityIndicator color={SPRUCE} />}
          <Text style={styles.buttonText}>{opening ? 'Opening photos' : selected ? `Save ${plural(photos.length)}` : 'Choose photos'}</Text>
        </Pressable>
      )}
    </View>
  );

      {selected ? (
        <>
          <Stage>
            {(size) => <Print key={selected.id} uri={selected.uri} border={border} size={size} label={`Photo ${selectedIndex + 1} with its border`} />}
          </Stage>

            <Stage>
              {(box) => (
                <Print
                  preview={preview}
                  shape={selected}
                  paper={paper}
                  border={border}
                  film={film}
                  box={box}
                  label={`Photo ${selectedIndex + 1}, ${paper.name}, ${film?.name ?? 'original colors'}`}
                />
              )}
            </Stage>

          <FilmStrip photos={photos} selectedId={selected.id} onSelect={setSelectedId} />

          <View style={styles.borders}>
            {BORDERS.map(({ label, value }) => (
              <Pressable
                key={label}
                disabled={saving}
                onPress={() => setBorder(value)}
                accessibilityRole="button"
                accessibilityLabel={`${label} border`}
                accessibilityState={{ selected: border === value }}
                style={[styles.border, border === value && styles.borderOn]}>
                {/* A tiny print drawn with this border's real proportions. */}
                <View style={[styles.swatch, { padding: 28 * value }]}>
                  <View style={styles.swatchPhoto} />
                </View>
                <Text style={[styles.borderText, border === value && styles.borderTextOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <View style={styles.welcome}>
          <View style={styles.samples} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Frame number={1}>
              <Sample width={56} height={38} sky="#8fa9b5" ground="#4d6257" />
            </Frame>
            <Frame number={2} circled>
              <Sample width={40} height={56} sky="#dba36c" ground="#7b4a3a" />
            </Frame>
            <Frame number={3}>
              <Sample width={56} height={56} sky="#c9bfa8" ground="#77705f" />
            </Frame>
            {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
              <Frame key={n} number={n} />
            ))}
          </View>
          <Text style={styles.headline}>Any shape in, matching squares out</Text>
          <Text style={styles.body}>Each photo gets a white border and saves at the same size. Nothing is cropped, and your originals stay as they are.</Text>
        </View>
      )}

            <View style={styles.borders}>
              <Text style={styles.label}>Border</Text>
              {BORDERS.map(({ label, value }) => (
                <Pressable
                  key={label}
                  disabled={busy}
                  onPress={() => setBorder(value)}
                  accessibilityRole="button"
                  accessibilityLabel={`${label} border`}
                  accessibilityState={{ selected: border === value }}
                  style={[styles.border, border === value && styles.borderOn]}>
                  <Text style={[styles.optionText, border === value && styles.on]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
      {footer}
    </SafeAreaView>
  );
}

function SavingBar({ done, total }: { done: number; total: number }) {
  return (
    <View
      style={styles.stage}
      onLayout={({ nativeEvent: { layout } }) => setSize(Math.floor(Math.min(layout.width - 40, layout.height, 640)))}>
      {size > 0 && children(size)}
    </View>
  );
}

/** Starts as blank paper, then the picture comes up like a print in a tray of developer. */
function Print({ uri, border, size, label }: { uri: string; border: number; size: number; label: string }) {
  const developed = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (active) Animated.timing(developed, { toValue: 1, duration: reduce ? 0 : 450, useNativeDriver: true }).start();
    });
    return () => {
      active = false;
    };
  }, [developed]);
  return (
    <View style={[styles.print, { width: size, height: size, padding: size * border }]}>
      <Animated.Image source={{ uri }} style={[styles.fill, { opacity: developed }]} resizeMode="contain" accessibilityLabel={label} />
    </View>
  );
}

function Sample({ width, height, sky, ground }: { width: number; height: number; sky: string; ground: string }) {
  return (
    <View style={styles.sample}>
      <View style={{ width, height, backgroundColor: sky, justifyContent: 'flex-end' }}>
        <View style={{ height: '38%', backgroundColor: ground }} />
      </View>
    </View>
  );
}

function TextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.textButton, (pressed || disabled) && styles.dim]}>
      <Text style={styles.textButtonText}>{label}</Text>
    </Pressable>
  );
}

const RAISED = '#403b38';
const PAPER = '#f4eee2';
const QUIET = '#bdb4a8';
const BUTTON = '#c93f26'; // the pencil red, darkened so white text stays readable

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SPRUCE },
  main: { flex: 1 },
  editor: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: SPRUCE },
  dim: { opacity: 0.5 },
  on: { color: WHITE },
  chosen: { borderColor: WHITE },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, paddingHorizontal: 20 },
  name: { fontSize: 17, fontWeight: '600', color: PAPER },
  textButton: { minHeight: 44, justifyContent: 'center' },
  textButtonText: { fontSize: 16, color: PAPER },

  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  print: { backgroundColor: 'white' },
  caption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  count: { fontFamily: MONO, fontSize: 14, color: EDGE_PRINT },

  borders: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 20 },
  border: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10 },
  borderOn: { backgroundColor: RAISED },
  borderText: { fontSize: 15, color: QUIET },
  borderTextOn: { color: PAPER },
  swatch: { width: 28, height: 28, backgroundColor: 'white' },
  swatchPhoto: { flex: 1, backgroundColor: '#7d8a8c' },

  welcome: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  samples: { flexDirection: 'row', marginHorizontal: -20, paddingLeft: 12, marginBottom: 32, overflow: 'hidden', backgroundColor: '#0f0d0c' },
  sample: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headline: { fontSize: 30, lineHeight: 36, fontWeight: '600', color: PAPER, marginBottom: 12, maxWidth: 340 },
  body: { fontSize: 17, lineHeight: 25, color: QUIET, maxWidth: 420 },

  footer: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, gap: 12 },
  message: { fontSize: 15, lineHeight: 21, color: PAPER },
  primary: { minHeight: 52, justifyContent: 'center', alignItems: 'center', borderRadius: 10, backgroundColor: BUTTON },
  primaryText: { fontSize: 17, fontWeight: '600', color: 'white' },
});
