import { NationalPark_500Medium } from '@expo-google-fonts/national-park/500Medium';
import { NationalPark_700Bold } from '@expo-google-fonts/national-park/700Bold';
import { useFonts } from 'expo-font';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { type Film, FILMS } from './src/films';
import { makeSquare } from './src/makeSquare';
import { Print, usePreview } from './src/Print';
import { canSavePhotos, savePhoto } from './src/savePhoto';

type Photo = { id: string; uri: string };

const BORDERS = [
  { label: 'Thin', value: 0.03 },
  { label: 'Medium', value: 0.07 },
  { label: 'Thick', value: 0.12 },
];

const plural = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

export default function App() {
  const [ready, fontError] = useFonts({ NationalPark_500Medium, NationalPark_700Bold });
  if (!ready && !fontError) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SquarePhotos />
    </SafeAreaProvider>
  );
}

function SquarePhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [border, setBorder] = useState(BORDERS[0].value);
  const [film, setFilm] = useState<Film | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const selectedIndex = Math.max(0, photos.findIndex((photo) => photo.id === selectedId));
  const selected = photos[selectedIndex];
  const preview = usePreview(selected?.uri);

  function removeSelected() {
    const next = photos[selectedIndex + 1] ?? photos[selectedIndex - 1];
    setPhotos(photos.filter((photo) => photo.id !== selected.id));
    setSelectedId(next?.id ?? '');
  }

  async function choosePhotos() {
    setMessage('');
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
      const added = result.assets.map((asset, i) => ({ id: `${batch}-${i}`, uri: asset.uri }));
      setPhotos((current) => [...current, ...added]);
      setSelectedId(added[0]?.id ?? selectedId);
    } catch {
      setMessage("Couldn't open your photos. Please try again.");
    }
  }

  async function saveAll() {
    setSaving(true);
    setMessage('');
    const failed: Photo[] = [];
    try {
      if (!(await canSavePhotos())) {
        setMessage('To save, allow this app to add photos in your phone’s Settings.');
        return;
      }
      // One at a time, so a big selection doesn't run the phone out of memory.
      for (const [i, photo] of photos.entries()) {
        setMessage(`Saving ${i + 1} of ${photos.length}…`);
        try {
          const bytes = await makeSquare(photo.uri, border, film);
          await savePhoto(bytes, `square-${photo.id}.jpg`);
        } catch (error) {
          console.warn('Photo failed', error);
          failed.push(photo);
        }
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
      setSaving(false);
    }
  }

  const footer = (
    <View style={styles.footer}>
      {message !== '' && (
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
      <Pressable
        onPress={selected ? saveAll : choosePhotos}
        disabled={saving}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, (pressed || saving) && styles.buttonPressed]}>
        <Text style={styles.buttonText}>{saving ? 'Saving…' : selected ? `Save ${plural(photos.length)}` : 'Choose photos'}</Text>
      </Pressable>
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
            Square Photos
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
            <TextButton label="Remove" onPress={removeSelected} disabled={saving} />
            <TextButton label="Add photos" onPress={choosePhotos} disabled={saving} />
          </View>
        </View>

        <Stage>
          {(size) => (
            <Print photo={preview} border={border} film={film} size={size} label={`Photo ${selectedIndex + 1}, ${film?.name ?? 'original colors'}`} />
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
                disabled={saving}
                onPress={() => setFilm(option)}
                accessibilityRole="button"
                accessibilityLabel={`${name} filter`}
                accessibilityState={{ selected: option === film }}
                style={styles.film}>
                <View style={[styles.filmPhoto, option === film && styles.chosen]}>
                  <Print photo={preview} border={0.05} film={option} size={72} />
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
              disabled={saving}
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
const REGULAR = 'NationalPark_500Medium';
const BOLD = 'NationalPark_700Bold';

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
  button: { minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 4, backgroundColor: WHITE },
  buttonPressed: { backgroundColor: SAGE },
  buttonText: { fontFamily: BOLD, fontSize: 18, color: SPRUCE },
});
