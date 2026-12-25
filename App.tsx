import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { makeSquare } from './src/makeSquare';
import { canSavePhotos, deleteTemp, savePhoto } from './src/savePhoto';

type Photo = { id: string; uri: string };

const BORDERS = [
  { label: 'Thin', value: 0.03 },
  { label: 'Medium', value: 0.07 },
  { label: 'Thick', value: 0.12 },
];

const plural = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

export default function App() {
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
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const selectedIndex = Math.max(0, photos.findIndex((photo) => photo.id === selectedId));
  const selected = photos[selectedIndex];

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
          const { bytes, tempUri } = await makeSquare(photo.uri, border);
          deleteTemp(tempUri);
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

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.name} accessibilityRole="header">
          Square Photos
        </Text>
        {selected && <TextButton label="Add photos" onPress={choosePhotos} disabled={saving} />}
      </View>

      {selected ? (
        <>
          <Stage>
            {(size) => <Print uri={selected.uri} border={border} size={size} label={`Photo ${selectedIndex + 1} with its border`} />}
          </Stage>

          <View style={styles.caption}>
            <Text style={styles.count}>
              {selectedIndex + 1} of {photos.length}
            </Text>
            <TextButton label="Remove" onPress={removeSelected} disabled={saving} />
          </View>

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
                style={[styles.thumb, item.id === selected.id && styles.thumbOn]}>
                <Print uri={item.uri} border={border} size={56} />
              </Pressable>
            )}
          />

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
          <View style={styles.samples} accessible={false}>
            <Sample width={64} height={40} sky="#8fa9b5" ground="#4d6257" />
            <Sample width={44} height={64} sky="#d9a679" ground="#7b4a3a" />
            <Sample width={56} height={56} sky="#c3beb0" ground="#77746b" />
          </View>
          <Text style={styles.headline}>Any shape in, matching squares out</Text>
          <Text style={styles.body}>Each photo gets a white border and saves at the same size. Nothing is cropped, and your originals stay as they are.</Text>
        </View>
      )}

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
          style={({ pressed }) => [styles.primary, (pressed || saving) && styles.dim]}>
          <Text style={styles.primaryText}>{saving ? 'Saving…' : selected ? `Save ${plural(photos.length)}` : 'Choose photos'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

/** Fills the free space and hands its child the largest square that fits. */
function Stage({ children }: { children: (size: number) => ReactNode }) {
  const [size, setSize] = useState(0);
  return (
    <View
      style={styles.stage}
      onLayout={({ nativeEvent: { layout } }) => setSize(Math.floor(Math.min(layout.width - 40, layout.height, 640)))}>
      {size > 0 && children(size)}
    </View>
  );
}

function Print({ uri, border, size, label }: { uri: string; border: number; size: number; label?: string }) {
  return (
    <View style={[styles.print, { width: size, height: size, padding: size * border }]}>
      <Image source={{ uri }} style={styles.fill} resizeMode="contain" accessibilityLabel={label} />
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

// Neutral greys, so the wall never tints how a photo's own colors look.
const WALL = '#262626';
const RAISED = '#3a3a3a';
const TEXT = '#f2f2f0';
const QUIET = '#b4b4b0';
const SAFELIGHT = '#c93f26'; // the red lamp of a darkroom, only on the main button

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: WALL },
  fill: { width: '100%', height: '100%' },
  dim: { opacity: 0.6 },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, paddingHorizontal: 20 },
  name: { fontSize: 17, fontWeight: '600', color: TEXT },
  textButton: { minHeight: 44, justifyContent: 'center' },
  textButtonText: { fontSize: 16, color: TEXT },

  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  print: { backgroundColor: 'white' },
  caption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  count: { fontSize: 15, color: QUIET, fontVariant: ['tabular-nums'] },

  strip: { flexGrow: 0 },
  stripContent: { gap: 4, paddingHorizontal: 16 },
  thumb: { padding: 2, borderWidth: 2, borderColor: 'transparent' },
  thumbOn: { borderColor: TEXT },

  borders: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 20 },
  border: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10 },
  borderOn: { backgroundColor: RAISED },
  borderText: { fontSize: 15, color: QUIET },
  borderTextOn: { color: TEXT },
  swatch: { width: 28, height: 28, backgroundColor: 'white' },
  swatchPhoto: { flex: 1, backgroundColor: '#7d8a8c' },

  welcome: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  samples: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  sample: { width: 80, height: 80, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  headline: { fontSize: 30, lineHeight: 36, fontWeight: '600', color: TEXT, marginBottom: 12, maxWidth: 340 },
  body: { fontSize: 17, lineHeight: 25, color: QUIET, maxWidth: 420 },

  footer: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, gap: 12 },
  message: { fontSize: 15, lineHeight: 21, color: TEXT },
  primary: { minHeight: 52, justifyContent: 'center', alignItems: 'center', borderRadius: 10, backgroundColor: SAFELIGHT },
  primaryText: { fontSize: 17, fontWeight: '600', color: 'white' },
});
