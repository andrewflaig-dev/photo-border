import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_700Bold } from '@expo-google-fonts/libre-franklin/700Bold';
import Slider from '@react-native-community/slider';
import { useFonts } from 'expo-font';
import * as ImagePicker from 'expo-image-picker';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Image, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { hsvToHex } from './src/color';
import { FILMS } from './src/films';
import { fitScale, PAPERS, SQUARE } from './src/geometry';
import { Grid } from './src/Grid';
import { makePrint } from './src/makePrint';
import { Mixer } from './src/Mixer';
import { Print, usePreview } from './src/Print';
import { recall, remember } from './src/remember';
import { canSavePhotos, canShareMany, clearOldCopies, deleteTemp, savePhoto, sharePhoto, sharePhotos, writePhoto } from './src/savePhoto';
import { COLORS, NARROWEST_BORDER, readSettings, saveSettings, type Settings, WIDEST_BORDER } from './src/settings';
import { Stage } from './src/Stage';
import { withTakenDate } from './src/takenDate';
import { BOLD, REGULAR, SAGE, SPRUCE, WHITE } from './src/theme';
import { Welcome } from './src/Welcome';
import { whenOnScreen } from './src/whenOnScreen';

// Keep the launch screen up until the fonts are ready, so nothing flashes or jumps.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 250, fade: true });

type Photo = {
  id: string;
  uri: string;
  width: number;
  height: number;
  taken: unknown;
  /** Set while this photo is edited on its own. The others share one look. */
  own?: Settings;
};

const TRACK = '#4a574e';
const THUMB = { width: 72, height: 72 };
const SHAPE_ICON = { width: 28, height: 28 };
const RAINBOW = [0, 45, 130, 200, 250, 310].map((h) => hsvToHex({ h, s: 0.65, v: 0.9 }));
const TABS = ['Filter', 'Shape', 'Border', 'Date'] as const;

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
  /** Files saved since photos were last picked, ready to share. */
  const [saved, setSaved] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [settings, setSettings] = useState(() => readSettings(recall('settings')));
  const [tab, setTab] = useState<(typeof TABS)[number]>('Filter');
  /** The sliders for a custom border color are open. */
  const [mixing, setMixing] = useState(false);
  /** The eyedropper is on. */
  const [picking, setPicking] = useState(false);
  /** All the photos are shown together. */
  const [grid, setGrid] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [opening, setOpening] = useState(false);
  const [sharing, setSharing] = useState(false);
  /** Asks whether to share one photo or all of them. */
  const [choosingShare, setChoosingShare] = useState(false);
  const [progress, setProgress] = useState<{ verb: 'Saving' | 'Preparing'; done: number; total: number } | null>(null);
  const [message, setMessage] = useState('');

  const selectedIndex = Math.max(0, photos.findIndex((photo) => photo.id === selectedId));
  const selected = photos[selectedIndex];
  const { border, color, paper, film, keepDate } = selected?.own ?? settings;
  const preview = usePreview(selected?.uri);
  const saving = progress !== null;
  const busy = opening || sharing || saving;
  const customColor = !COLORS.some(({ value }) => value === color);

  useEffect(() => remember('settings', saveSettings(settings)), [settings]);

  // Android may close the app while the picker is open. The chosen photos are then waiting here, and
  // are only copied when asked for, so clearing old copies first is safe.
  useEffect(() => {
    clearOldCopies();
    ImagePicker.getPendingResultAsync()
      .then((result) => {
        if (result && 'assets' in result && result.assets) addPhotos(result.assets);
      })
      .catch((error) => console.warn('Could not recover the chosen photos', error));
  }, []);

  function addPhotos(assets: ImagePicker.ImagePickerAsset[]) {
    const batch = Date.now();
    const added = assets.map((asset, i) => ({ id: `${batch}-${i}`, uri: asset.uri, width: asset.width, height: asset.height, taken: asset.exif?.DateTimeOriginal }));
    setPhotos((current) => [...current, ...added]);
    setSaved([]);
    if (added.length) setSelectedId(added[0].id);
  }

  const setOwn = (own?: Settings) => setPhotos((current) => current.map((photo) => (photo.id === selected.id ? { ...photo, own } : photo)));

  function change(changes: Partial<Settings>) {
    if (selected.own) setOwn({ ...selected.own, ...changes });
    else setSettings((current) => ({ ...current, ...changes }));
  }

  // Without a date in the file, the photo library uses the current date and time.
  async function print(photo: Photo) {
    const { paper, border, color, film, keepDate } = photo.own ?? settings;
    return withTakenDate(await makePrint(photo.uri, paper, border, color, film), keepDate ? photo.taken : null);
  }

  async function share(getFiles: () => string[] | Promise<string[]>) {
    setMessage('');
    setSharing(true);
    try {
      const files = await getFiles();
      if (files.length > 1) await sharePhotos(files);
      else if (files.length) await sharePhoto(files[0]);
    } catch (error) {
      console.warn('Sharing failed', error);
      setMessage("Couldn't share. Please try again.");
    } finally {
      setSharing(false);
    }
  }

  async function shareSelected() {
    setChoosingShare(false);
    await share(async () => [await writePhoto(await print(selected), `photo-border-${selected.id}.jpg`)]);
  }

  function removeSelected() {
    setMessage('');
    setPicking(false);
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
        exif: true,
      });
      if (!result.canceled) addPhotos(result.assets);
    } catch {
      setMessage("Couldn't open your photos. Please try again.");
    } finally {
      setOpening(false);
    }
  }

  /** Makes every print and hands it to `use`, which returns its file. */
  async function printAll(use: (bytes: Uint8Array, name: string) => Promise<string>) {
    const failed: Photo[] = [];
    const files: string[] = [];
    // One at a time, so a big selection doesn't run the phone out of memory.
    for (const [i, photo] of photos.entries()) {
      // iPhones don't let apps draw with the graphics chip in the background, for example with the screen locked.
      if (Platform.OS === 'ios') await whenOnScreen(AppState);
      try {
        files.push(await use(await print(photo), `photo-border-${photo.id}.jpg`));
      } catch (error) {
        console.warn('Photo failed', error);
        failed.push(photo);
      }
      setProgress((current) => current && { ...current, done: i + 1 });
    }
    return { failed, files };
  }

  async function shareAll() {
    setChoosingShare(false);
    setProgress({ verb: 'Preparing', done: 0, total: photos.length });
    await share(async () => {
      try {
        const { failed, files } = await printAll(writePhoto);
        if (failed.length) setMessage(`${plural(failed.length)} couldn’t be prepared.`);
        return files;
      } finally {
        setProgress(null);
      }
    });
  }

  async function saveAll() {
    setPicking(false);
    setGrid(false);
    setChoosingShare(false);
    setProgress({ verb: 'Saving', done: 0, total: photos.length });
    setMessage('');
    try {
      if (!(await canSavePhotos())) {
        setMessage('To save, allow this app to add photos in your phone’s Settings.');
        return;
      }
      const { failed, files } = await printAll(savePhoto);
      setPhotos(failed);
      setSaved((current) => [...current, ...files]);
      // The picker made its own copies. They stay until the end, since the strip shows them while saving.
      photos.filter((photo) => !failed.includes(photo)).forEach((photo) => deleteTemp(photo.uri));
      setMessage(
        failed.length
          ? `Saved ${plural(files.length)}. ${plural(failed.length)} didn’t save and can be retried.`
          : `Saved ${plural(files.length)} to your library.`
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
        <View style={styles.messageRow}>
          <Text style={[styles.message, styles.messageText]} accessibilityLiveRegion="polite">
            {message}
          </Text>
          {!selected && saved.length > 1 && canShareMany && <TextButton label="Share all" onPress={() => share(() => saved)} disabled={busy} />}
        </View>
      )}
      {!selected && saved.length > 0 && (
        <FlatList
          horizontal
          data={saved}
          keyExtractor={(uri) => uri}
          showsHorizontalScrollIndicator={false}
          style={styles.saved}
          contentContainerStyle={styles.stripContent}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => share(() => [item])}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel={`Share saved photo ${index + 1}`}
              style={({ pressed }) => [styles.savedPhoto, (pressed || busy) && styles.dim]}>
              <Image source={{ uri: item }} style={styles.savedImage} resizeMode="contain" />
              <Text style={styles.textButtonText}>Share</Text>
            </Pressable>
          )}
        />
      )}
      {progress ? (
        <ProgressBar {...progress} />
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
            {choosingShare ? (
              <View style={styles.bar}>
                <TextButton label="Share this" onPress={shareSelected} disabled={busy} />
                <TextButton label={`Share all ${photos.length}`} onPress={shareAll} disabled={busy} />
                <TextButton label="Cancel" onPress={() => setChoosingShare(false)} disabled={busy} />
              </View>
            ) : (
              <View style={styles.bar}>
                <Text style={styles.count}>
                  {selectedIndex + 1} of {photos.length}
                </Text>
                <View style={styles.barActions}>
                  {photos.length > 1 && (
                    <TextButton
                      label="Grid"
                      onPress={() => {
                        setPicking(false);
                        setGrid(true);
                      }}
                      disabled={busy}
                    />
                  )}
                  <TextButton label="Share" onPress={() => (canShareMany && photos.length > 1 ? setChoosingShare(true) : shareSelected())} disabled={busy} />
                  <TextButton label="Remove" onPress={removeSelected} disabled={busy} />
                </View>
              </View>
            )}

            <Stage>
              {(box) => (
                // Hold to see the photo without its filter. Screen readers use the Original button instead.
                <Pressable accessible={false} onPressIn={() => setComparing(true)} onPressOut={() => setComparing(false)}>
                  <Print
                    preview={preview}
                    shape={selected}
                    paper={paper}
                    border={border}
                    color={color}
                    film={comparing ? null : film}
                    box={box}
                    label={`Photo ${selectedIndex + 1}, ${paper.name}, ${film?.name ?? 'original colors'}`}
                    onPick={picking && !busy ? (color) => change({ color }) : undefined}
                  />
                </Pressable>
              )}
            </Stage>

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
                  accessibilityLabel={`Show photo ${index + 1}${item.own ? ', edited on its own' : ''}`}
                  accessibilityState={{ selected: item.id === selected.id }}
                  style={[styles.thumb, item.id === selected.id && styles.chosen]}>
                  <Image source={{ uri: item.uri }} style={styles.thumbPhoto} resizeMode="cover" />
                  {item.own && <View style={styles.ownDot} />}
                </Pressable>
              )}
              ListFooterComponent={
                <Pressable
                  onPress={choosePhotos}
                  disabled={busy}
                  accessibilityRole="button"
                  accessibilityLabel="Add photos"
                  style={({ pressed }) => [styles.add, (pressed || busy) && styles.dim]}>
                  <View style={styles.addLine} />
                  <View style={[styles.addLine, styles.addUp]} />
                </Pressable>
              }
            />

            {(photos.length > 1 || selected.own) && (
              <View style={styles.own}>
                <Text style={[styles.optionText, selected.own && styles.on]}>Edit only this photo</Text>
                <Switch
                  value={!!selected.own}
                  onValueChange={(on) => setOwn(on ? settings : undefined)}
                  disabled={busy}
                  accessibilityLabel="Edit only this photo"
                  trackColor={{ false: TRACK, true: SAGE }}
                  ios_backgroundColor={TRACK}
                  thumbColor={WHITE}
                />
              </View>
            )}

            <View style={styles.panel}>
              {/* Only hidden, so the filter pictures don't have to be drawn again each time. */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={[styles.strip, tab !== 'Filter' && styles.hidden]}
                contentContainerStyle={styles.films}>
                {[null, ...FILMS].map((option) => {
                  const name = option?.name ?? 'Original';
                  return (
                    <Pressable
                      key={name}
                      disabled={busy}
                      onPress={() => change({ film: option })}
                      accessibilityRole="button"
                      accessibilityLabel={`${name} filter`}
                      accessibilityState={{ selected: option === film }}
                      style={styles.film}>
                      <View style={[styles.filmPhoto, option === film && styles.chosen]}>
                        <Print preview={preview} shape={selected} paper={SQUARE} border={0.05} color={color} film={option} box={THUMB} />
                      </View>
                      <Text style={[styles.optionText, option === film && styles.on]}>{name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {tab === 'Shape' && (
                <View style={styles.shapes}>
                  {PAPERS.map((option) => {
                    const scale = fitScale(option, SHAPE_ICON);
                    const on = option === paper;
                    return (
                      <Pressable
                        key={option.ratio}
                        disabled={busy}
                        onPress={() => change({ paper: option })}
                        accessibilityRole="button"
                        accessibilityLabel={option.name}
                        accessibilityState={{ selected: on }}
                        style={styles.shape}>
                        <View style={styles.shapeIcon}>
                          <View style={[styles.outline, { width: option.width * scale, height: option.height * scale }, on && styles.outlineOn]} />
                        </View>
                        <Text style={[styles.optionText, on && styles.on]}>{option.ratio}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {tab === 'Border' && mixing && (
                <View style={styles.mixer}>
                  <Mixer color={color} disabled={busy} onChange={(color) => change({ color })} />
                  <View style={styles.mixerSide}>
                    <EyedropperButton on={picking} disabled={busy} onPress={() => setPicking(!picking)} />
                    <TextButton label="Done" onPress={() => setMixing(false)} disabled={false} />
                  </View>
                </View>
              )}

              {tab === 'Border' && !mixing && (
                <View style={styles.rows}>
                  {picking ? (
                    <View style={styles.row}>
                      <Text style={[styles.optionText, styles.on]}>Drag across the photo to pick a color</Text>
                    </View>
                  ) : (
                    <View style={styles.row}>
                      <Text style={styles.label}>Width</Text>
                      <Slider
                        style={styles.slider}
                        value={border}
                        minimumValue={NARROWEST_BORDER}
                        maximumValue={WIDEST_BORDER}
                        step={0.01}
                        onValueChange={(value) => change({ border: Math.round(value * 100) / 100 })}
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
                  <View style={styles.row}>
                    <Text style={styles.label}>Color</Text>
                    {COLORS.map(({ label, value }) => (
                      <Pressable
                        key={value}
                        disabled={busy}
                        onPress={() => change({ color: value })}
                        accessibilityRole="button"
                        accessibilityLabel={`${label} border`}
                        accessibilityState={{ selected: color === value }}
                        style={[styles.swatch, color === value && styles.chosen]}>
                        <View style={[styles.swatchColor, { backgroundColor: value }]} />
                      </Pressable>
                    ))}
                    <Pressable
                      disabled={busy}
                      onPress={() => setMixing(true)}
                      accessibilityRole="button"
                      accessibilityLabel="Custom border color"
                      accessibilityState={{ selected: customColor }}
                      style={[styles.swatch, customColor && styles.chosen]}>
                      <View style={[styles.swatchColor, styles.rainbow]}>
                        {(customColor ? [color] : RAINBOW).map((stripe) => (
                          <View key={stripe} style={{ flex: 1, backgroundColor: stripe }} />
                        ))}
                      </View>
                    </Pressable>
                    <EyedropperButton on={picking} disabled={busy} onPress={() => setPicking(!picking)} />
                  </View>
                </View>
              )}

              {tab === 'Date' && (
                <View style={styles.rows}>
                  <View style={styles.dates}>
                    <DateButton label="Original" on={keepDate} disabled={busy} onPress={() => change({ keepDate: true })} />
                    <DateButton label="Today" on={!keepDate} disabled={busy} onPress={() => change({ keepDate: false })} />
                  </View>
                  <Text style={styles.hint}>{keepDate ? 'Copies sort next to the originals' : 'Copies sort with your newest photos'}</Text>
                </View>
              )}
            </View>

            <View style={styles.tabs} accessibilityRole="tablist">
              {TABS.map((name) => (
                <Pressable
                  key={name}
                  onPress={() => {
                    setTab(name);
                    setMixing(false);
                    setPicking(false);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: name === tab }}
                  style={styles.tab}>
                  <Text style={[styles.tabText, name === tab && styles.on]}>{name}</Text>
                </Pressable>
              ))}
            </View>
            {grid && (
              <Grid
                items={photos.map(({ id, uri, own }) => ({ id, uri, look: own ?? settings }))}
                onSelect={(id) => {
                  setSelectedId(id);
                  setGrid(false);
                }}
                onClose={() => setGrid(false)}
              />
            )}
          </View>
        )}
      </View>
      {footer}
    </SafeAreaView>
  );
}

function EyedropperButton({ on, disabled, onPress }: { on: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Pick a border color from the photo"
      accessibilityState={{ selected: on }}
      style={[styles.swatch, on && styles.eyedropperOn]}>
      <Image source={require('./assets/eyedropper.png')} style={styles.eyedropper} tintColor={on ? SPRUCE : WHITE} />
    </Pressable>
  );
}

function DateButton({ label, on, disabled, onPress }: { label: string; on: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} date`}
      accessibilityState={{ selected: on }}
      style={[styles.date, on && styles.chosen]}>
      <Text style={[styles.optionText, on && styles.on]}>{label}</Text>
    </Pressable>
  );
}

function ProgressBar({ verb, done, total }: { verb: string; done: number; total: number }) {
  return (
    <View
      style={styles.saving}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${verb} photos`}
      accessibilityValue={{ min: 0, max: total, now: done }}>
      <Text style={styles.message}>
        {verb} {Math.min(done + 1, total)} of {total}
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

  strip: { flexGrow: 0 },
  stripContent: { gap: 4, paddingHorizontal: 20, paddingVertical: 8 },
  thumb: { width: 48, height: 48, borderWidth: 2, borderColor: 'transparent' },
  thumbPhoto: { width: '100%', height: '100%' },
  ownDot: { position: 'absolute', right: 4, bottom: 4, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: SPRUCE, backgroundColor: WHITE },
  own: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  add: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  addLine: { position: 'absolute', width: 20, height: 2, backgroundColor: WHITE },
  addUp: { transform: [{ rotate: '90deg' }] },
  saved: { flexGrow: 0, marginHorizontal: -20 },
  savedPhoto: { width: 72, alignItems: 'center', gap: 4 },
  savedImage: { width: 64, height: 64 },

  // Every tab has the same height, so the photo doesn't change size when you switch.
  panel: { minHeight: 120, justifyContent: 'center' },
  hidden: { display: 'none' },
  rows: { paddingHorizontal: 20 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: REGULAR, fontSize: 15, color: SAGE, width: 48 },
  optionText: { fontFamily: REGULAR, fontSize: 15, color: SAGE },

  films: { gap: 12, paddingHorizontal: 20 },
  film: { alignItems: 'center', gap: 4 },
  filmPhoto: { padding: 2, borderWidth: 2, borderColor: 'transparent' },

  shapes: { flexDirection: 'row', paddingHorizontal: 12 },
  shape: { flex: 1, minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: 8 },
  shapeIcon: { height: 28, justifyContent: 'center' },
  outline: { borderWidth: 1.5, borderColor: SAGE },
  outlineOn: { borderColor: WHITE, backgroundColor: WHITE },

  slider: { flex: 1, height: 44 },
  percent: { fontFamily: REGULAR, fontSize: 15, color: WHITE, width: 40, textAlign: 'right' },
  swatch: { width: 44, flexShrink: 1, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatchColor: { width: 32, height: 32, borderRadius: 16 },

  rainbow: { flexDirection: 'row', overflow: 'hidden' },
  eyedropper: { width: 24, height: 24 },
  eyedropperOn: { backgroundColor: WHITE },
  mixer: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  mixerSide: { width: 44, alignItems: 'center', justifyContent: 'space-around' },

  dates: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  date: { minHeight: 44, minWidth: 112, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent', borderRadius: 4 },
  hint: { fontFamily: REGULAR, fontSize: 15, color: SAGE, textAlign: 'center', marginTop: 12 },

  tabs: { flexDirection: 'row', paddingHorizontal: 12 },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontFamily: REGULAR, fontSize: 17, color: SAGE },

  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16, gap: 12 },
  message: { fontFamily: REGULAR, fontSize: 16, lineHeight: 22, color: WHITE },
  messageRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  messageText: { flex: 1 },
  saving: { minHeight: 52, justifyContent: 'center', gap: 10 },
  track: { height: 4, backgroundColor: TRACK },
  fill: { height: 4, backgroundColor: WHITE },
  button: { minHeight: 52, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 4, backgroundColor: WHITE },
  buttonPressed: { backgroundColor: SAGE },
  buttonText: { fontFamily: BOLD, fontSize: 18, color: SPRUCE },
});
