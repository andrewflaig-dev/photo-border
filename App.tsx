import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_700Bold } from '@expo-google-fonts/libre-franklin/700Bold';
import Slider from '@react-native-community/slider';
import { useFonts } from 'expo-font';
import * as ImagePicker from 'expo-image-picker';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Image, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { type Film, FILMS } from './src/films';
import { fitScale, PAPERS, SQUARE } from './src/geometry';
import { makePrint } from './src/makePrint';
import { Print, usePreview } from './src/Print';
import { canSavePhotos, clearPickedPhotos, deleteTemp, savePhoto } from './src/savePhoto';
import { Stage } from './src/Stage';
import { BOLD, REGULAR, SAGE, SPRUCE, WHITE } from './src/theme';
import { Welcome } from './src/Welcome';
import { whenOnScreen } from './src/whenOnScreen';

// Keep the launch screen up until the fonts are ready, so nothing flashes or jumps.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 250, fade: true });

type Photo = { id: string; uri: string; width: number; height: number };

const BORDERS = [
  { label: 'Thin', value: 0.03 },
  { label: 'Medium', value: 0.07 },
  { label: 'Thick', value: 0.12 },
];
const WIDEST_BORDER = 0.3;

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
  const [preset, setPreset] = useState(BORDERS[0].value);
  // The slider keeps its place when you switch to Thin, Medium or Thick and back.
  const [custom, setCustom] = useState<number | null>(null);
  const [customOn, setCustomOn] = useState(false);
  const border = customOn && custom !== null ? custom : preset;
  const [paper, setPaper] = useState(SQUARE);
  const [film, setFilm] = useState<Film | null>(null);
  const [opening, setOpening] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState('');
  const controls = useRef<ScrollViewInstance>(null);

  const selectedIndex = Math.max(0, photos.findIndex((photo) => photo.id === selectedId));
  const selected = photos[selectedIndex];
  const preview = usePreview(selected?.uri);
  const saving = progress !== null;
  const busy = opening || saving;

  // Android may close the app while the picker is open. The chosen photos are then waiting here, and
  // are only copied when asked for, so clearing old copies first is safe.
  useEffect(() => {
    clearPickedPhotos();
    ImagePicker.getPendingResultAsync()
      .then((result) => {
        if (result && 'assets' in result && result.assets) addPhotos(result.assets);
      })
      .catch((error) => console.warn('Could not recover the chosen photos', error));
  }, []);

  function addPhotos(assets: ImagePicker.ImagePickerAsset[]) {
    const batch = Date.now();
    const added = assets.map((asset, i) => ({ id: `${batch}-${i}`, uri: asset.uri, width: asset.width, height: asset.height }));
    setPhotos((current) => [...current, ...added]);
    if (added.length) setSelectedId(added[0].id);
  }

  function openCustom() {
    setCustom(custom ?? preset);
    setCustomOn(true);
  }

  function removeSelected() {
    setMessage('');
    const next = photos[selectedIndex + 1] ?? photos[selectedIndex - 1];
    setPhotos(photos.filter((photo) => photo.id !== selected.id));
    setSelectedId(next?.id ?? '');
    deleteTemp(selected.uri);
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
      if (!result.canceled) addPhotos(result.assets);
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
        // iPhones don't let apps draw with the graphics chip in the background, for example with the screen locked.
        if (Platform.OS === 'ios') await whenOnScreen(AppState);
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
      // The picker made its own copies. They stay until the end, since the strip shows them while saving.
      photos.filter((photo) => !failed.includes(photo)).forEach((photo) => deleteTemp(photo.uri));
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

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.main}>
        <Welcome active={!selected} />
        {selected && (
          <View style={styles.editor}>
            <View style={styles.bar}>
              <Text style={styles.count}>
                {selectedIndex + 1} of {photos.length}
              </Text>
              <View style={styles.barActions}>
                <TextButton label="Remove" onPress={removeSelected} disabled={busy} />
                <TextButton label="Add photos" onPress={choosePhotos} disabled={busy} />
              </View>
            </View>

            <Stage minHeight={200}>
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

            {/* Scrolls on small phones, where not everything fits. The slider opens at the end, so it moves into view. */}
            <ScrollView
              ref={controls}
              style={styles.controls}
              alwaysBounceVertical={false}
              onContentSizeChange={() => customOn && controls.current?.scrollToEnd()}>
              {photos.length > 1 && (
                <FlatList
                  horizontal
                  data={photos}
                  keyExtractor={(photo) => photo.id}
                  showsHorizontalScrollIndicator={false}
                  style={styles.strip}
                  contentContainerStyle={styles.stripContent}
                  renderItem={({ item, index }) => (
                    <Pressable
                      onPress={() => setSelectedId(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Show photo ${index + 1}`}
                      accessibilityState={{ selected: item.id === selected.id }}
                      style={[styles.thumb, item.id === selected.id && styles.chosen]}>
                      <Image source={{ uri: item.uri }} style={styles.thumbPhoto} resizeMode="cover" />
                    </Pressable>
                  )}
                />
              )}

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.films}>
                {[null, ...FILMS].map((option) => {
                  const name = option?.name ?? 'Original';
                  return (
                    <Pressable
                      key={name}
                      disabled={busy}
                      onPress={() => setFilm(option)}
                      accessibilityRole="button"
                      accessibilityLabel={`${name} filter`}
                      accessibilityState={{ selected: option === film }}
                      style={styles.film}>
                      <View style={[styles.filmPhoto, option === film && styles.chosen]}>
                        <Print preview={preview} shape={selected} paper={SQUARE} border={0.05} film={option} box={THUMB} />
                      </View>
                      <Text style={[styles.optionText, option === film && styles.on]}>{name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.borders}>
                <Text style={styles.label}>Shape</Text>
                {PAPERS.map((option) => {
                  const scale = fitScale(option, SHAPE_ICON);
                  const on = option === paper;
                  return (
                    <Pressable
                      key={option.ratio}
                      disabled={busy}
                      onPress={() => setPaper(option)}
                      accessibilityRole="button"
                      accessibilityLabel={option.name}
                      accessibilityState={{ selected: on }}
                      style={[styles.shape, on && styles.borderOn]}>
                      <View style={styles.shapeIcon}>
                        <View style={[styles.outline, { width: option.width * scale, height: option.height * scale }, on && styles.chosen]} />
                      </View>
                      <Text style={[styles.optionText, on && styles.on]}>{option.ratio}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.borders}>
                <Text style={styles.label}>Border</Text>
                {BORDERS.map(({ label, value }) => (
                  <BorderButton
                    key={label}
                    label={label}
                    on={!customOn && preset === value}
                    disabled={busy}
                    onPress={() => {
                      setPreset(value);
                      setCustomOn(false);
                    }}
                  />
                ))}
                <BorderButton label="Custom" on={customOn} disabled={busy} onPress={openCustom} />
              </View>
              {customOn && (
                <View style={styles.custom}>
                  <Slider
                    style={styles.slider}
                    value={border}
                    minimumValue={0.01}
                    maximumValue={WIDEST_BORDER}
                    step={0.01}
                    onValueChange={(value) => setCustom(Math.round(value * 100) / 100)}
                    disabled={busy}
                    tapToSeek
                    minimumTrackTintColor={WHITE}
                    maximumTrackTintColor={SAGE}
                    thumbTintColor={WHITE}
                    accessibilityLabel="Border width"
                  />
                  <Text style={styles.percent}>{Math.round(border * 100)}%</Text>
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </View>
      {footer}
    </SafeAreaView>
  );
}

function BorderButton({ label, on, disabled, onPress }: { label: string; on: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} border`}
      accessibilityState={{ selected: on }}
      style={[styles.border, on && styles.borderOn]}>
      <Text style={[styles.optionText, on && styles.on]}>{label}</Text>
    </Pressable>
  );
}

function SavingBar({ done, total }: { done: number; total: number }) {
  return (
    <View
      style={styles.saving}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Saving photos"
      accessibilityValue={{ min: 0, max: total, now: done }}>
      <Text style={styles.message}>
        Saving {Math.min(done + 1, total)} of {total}
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(done / total) * 100}%` }]} />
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SPRUCE },
  main: { flex: 1 },
  editor: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: SPRUCE },
  dim: { opacity: 0.5 },
  on: { color: WHITE },
  chosen: { borderColor: WHITE },

  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: 20 },
  barActions: { flexDirection: 'row', gap: 24 },
  count: { fontFamily: REGULAR, fontSize: 17, color: SAGE },
  textButton: { minHeight: 44, justifyContent: 'center' },
  textButtonText: { fontFamily: REGULAR, fontSize: 17, color: WHITE },

  controls: { flexGrow: 0 },
  strip: { flexGrow: 0 },
  stripContent: { gap: 4, paddingHorizontal: 20, paddingVertical: 8 },
  thumb: { width: 48, height: 48, borderWidth: 2, borderColor: 'transparent' },
  thumbPhoto: { width: '100%', height: '100%' },

  films: { gap: 12, paddingHorizontal: 20, paddingTop: 8 },
  film: { alignItems: 'center', gap: 4 },
  filmPhoto: { padding: 2, borderWidth: 2, borderColor: 'transparent' },
  optionText: { fontFamily: REGULAR, fontSize: 15, color: SAGE },

  borders: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  label: { fontFamily: REGULAR, fontSize: 15, color: SAGE, marginRight: 'auto' },
  border: { minHeight: 44, width: 72, flexShrink: 1, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent' },
  custom: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 },
  slider: { flex: 1, height: 44 },
  percent: { fontFamily: REGULAR, fontSize: 15, color: WHITE, width: 40, textAlign: 'right' },
  shape: { minHeight: 52, width: 46, flexShrink: 1, alignItems: 'center', justifyContent: 'center', gap: 2, borderBottomWidth: 2, borderColor: 'transparent' },
  shapeIcon: { height: 20, justifyContent: 'center' },
  outline: { borderWidth: 1.5, borderColor: SAGE },
  borderOn: { borderColor: WHITE },

  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16, gap: 12 },
  message: { fontFamily: REGULAR, fontSize: 16, lineHeight: 22, color: WHITE },
  saving: { minHeight: 52, justifyContent: 'center', gap: 10 },
  track: { height: 4, backgroundColor: '#4a574e' },
  fill: { height: 4, backgroundColor: WHITE },
  button: { minHeight: 52, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 4, backgroundColor: WHITE },
  buttonPressed: { backgroundColor: SAGE },
  buttonText: { fontFamily: BOLD, fontSize: 18, color: SPRUCE },
});
