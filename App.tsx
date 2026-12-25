import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_700Bold } from '@expo-google-fonts/libre-franklin/700Bold';
import { useFonts } from 'expo-font';
import * as ImagePicker from 'expo-image-picker';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { type Film, FILMS } from './src/films';
import { makeSquare } from './src/makeSquare';
import { Print, usePreview } from './src/Print';
import { canSavePhotos, savePhoto } from './src/savePhoto';

// Keep the launch screen up until the fonts are ready, so nothing flashes or jumps.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 250, fade: true });

type Photo = { id: string; uri: string; width: number; height: number };

const BORDERS = [
  { label: 'Thin', value: 0.03 },
  { label: 'Medium', value: 0.07 },
  { label: 'Thick', value: 0.12 },
];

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
        try {
          const bytes = await makeSquare(photo.uri, border, film);
          await savePhoto(bytes, `square-${photo.id}.jpg`);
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

  if (!selected) {
    return (
      <SafeAreaView style={styles.screen}>
        <Stage>
          {(size) => (
            <Image
              source={require('./assets/farm.jpg')}
              style={{ width: size, height: size }}
              accessibilityLabel="Two silos and red barns at the end of a grass track, printed with a white border"
            />
          )}
        </Stage>
        <View style={styles.welcome}>
          <Text style={styles.credit}>Photo: Don O’Brien, CC BY 2.0, edited</Text>
          <Text style={styles.title} accessibilityRole="header">
            Photo Border
          </Text>
          <Text style={styles.intro}>Put a white border on your photos and save them all as the same size square.</Text>
        </View>
        {footer}
      </SafeAreaView>
    );
  }

  return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.bar}>
          <Text style={styles.count}>
            {selectedIndex + 1} of {photos.length}
          </Text>
          <View style={styles.barActions}>
            <TextButton label="Remove" onPress={removeSelected} disabled={busy} />
            <TextButton label="Add photos" onPress={choosePhotos} disabled={busy} />
          </View>
        </View>

        <Stage>
          {(size) => (
            <Print preview={preview} shape={selected} border={border} film={film} size={size} label={`Photo ${selectedIndex + 1}, ${film?.name ?? 'original colors'}`} />
          )}
        </Stage>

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
                  <Print preview={preview} shape={selected} border={0.05} film={option} size={72} />
                </View>
                <Text style={[styles.optionText, option === film && styles.on]}>{name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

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

        {footer}
      </SafeAreaView>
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

/** Fills the free space and hands its child the largest square that fits. */
function Stage({ children }: { children: (size: number) => ReactNode }) {
  const [size, setSize] = useState(0);
  return (
    <View
      style={styles.stage}
      onLayout={({ nativeEvent: { layout } }) => setSize(Math.floor(Math.min(layout.width - 40, layout.height - 16, 640)))}>
      {size > 0 && children(size)}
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

// Spruce green, so the white prints are the brightest thing on screen.
const SPRUCE = '#2f3a33';
const WHITE = '#f3f4ef';
const SAGE = '#b4beb2';
const REGULAR = 'LibreFranklin_500Medium';
const BOLD = 'LibreFranklin_700Bold';

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SPRUCE },
  dim: { opacity: 0.5 },
  on: { color: WHITE },
  chosen: { borderColor: WHITE },

  welcome: { paddingHorizontal: 20, paddingBottom: 12 },
  credit: { fontFamily: REGULAR, fontSize: 13, lineHeight: 18, color: SAGE },
  title: { fontFamily: BOLD, fontSize: 32, lineHeight: 38, color: WHITE, marginTop: 28 },
  intro: { fontFamily: REGULAR, fontSize: 17, lineHeight: 24, color: WHITE, marginTop: 8, maxWidth: 330 },

  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: 20 },
  barActions: { flexDirection: 'row', gap: 24 },
  count: { fontFamily: REGULAR, fontSize: 17, color: SAGE },
  textButton: { minHeight: 44, justifyContent: 'center' },
  textButtonText: { fontFamily: REGULAR, fontSize: 17, color: WHITE },

  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },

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
  border: { minHeight: 44, minWidth: 76, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent' },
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
