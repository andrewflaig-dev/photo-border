import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { makeSquare } from './src/makeSquare';
import { canSavePhotos, deleteTemp, savePhoto } from './src/savePhoto';

type Photo = { id: string; uri: string };

const BORDERS = [
  { label: 'None', value: 0 },
  { label: 'Thin', value: 0.03 },
  { label: 'Medium', value: 0.07 },
  { label: 'Thick', value: 0.12 },
];

const plural = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SquarePhotos />
    </SafeAreaProvider>
  );
}

function SquarePhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [border, setBorder] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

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
      <Text style={styles.title} accessibilityRole="header">
        Square Photos
      </Text>

      <FlatList
        data={photos}
        numColumns={3}
        keyExtractor={(photo) => photo.id}
        style={styles.list}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        ListEmptyComponent={
          <Text style={styles.empty}>Choose photos to give them a white border and make them all the same square size.</Text>
        }
        renderItem={({ item, index }) => (
          <Pressable
            style={styles.square}
            disabled={saving}
            onPress={() => setPhotos((current) => current.filter((p) => p.id !== item.id))}
            accessibilityRole="button"
            accessibilityLabel={`Remove photo ${index + 1}`}>
            <Image source={{ uri: item.uri }} style={{ width: `${100 - border * 200}%`, height: `${100 - border * 200}%` }} resizeMode="contain" />
          </Pressable>
        )}
      />

      <View style={styles.controls}>
        {photos.length > 0 && (
          <>
            <Text style={styles.hint}>{plural(photos.length)} · Tap one to remove it</Text>
            <Text style={styles.label}>Extra border</Text>
            <View style={styles.options}>
              {BORDERS.map(({ label, value }) => (
                <Pressable
                  key={label}
                  disabled={saving}
                  onPress={() => setBorder(value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: border === value }}
                  style={[styles.option, border === value && styles.optionOn]}>
                  <Text style={[styles.optionText, border === value && styles.optionTextOn]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {message !== '' && (
          <Text style={styles.message} accessibilityLiveRegion="polite">
            {message}
          </Text>
        )}
        <Button label={photos.length ? 'Add more photos' : 'Choose photos'} onPress={choosePhotos} disabled={saving} quiet={photos.length > 0} />
        {photos.length > 0 && <Button label={saving ? 'Saving…' : `Save ${plural(photos.length)}`} onPress={saveAll} disabled={saving} />}
      </View>
    </SafeAreaView>
  );
}

function Button(props: { label: string; onPress: () => void; disabled: boolean; quiet?: boolean }) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, props.quiet && styles.buttonQuiet, (pressed || props.disabled) && styles.dim]}>
      <Text style={[styles.buttonText, props.quiet && styles.buttonTextQuiet]}>{props.label}</Text>
    </Pressable>
  );
}

const INK = '#1c2b2a';

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#d5dedb' },
  title: { fontSize: 28, fontWeight: '700', color: INK, paddingHorizontal: 16, paddingVertical: 12 },
  list: { flex: 1 },
  grid: { paddingHorizontal: 16, paddingBottom: 16, gap: 8, flexGrow: 1 },
  row: { gap: 8 },
  empty: { fontSize: 17, lineHeight: 25, color: INK },
  square: { flex: 1, maxWidth: '32%', aspectRatio: 1, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  controls: { padding: 16, gap: 10 },
  hint: { fontSize: 15, color: INK },
  label: { fontSize: 15, fontWeight: '600', color: INK },
  options: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 8, borderWidth: 1, borderColor: INK },
  optionOn: { backgroundColor: INK },
  optionText: { fontSize: 15, color: INK },
  optionTextOn: { color: 'white', fontWeight: '600' },
  message: { fontSize: 15, lineHeight: 21, color: INK },
  button: { minHeight: 52, justifyContent: 'center', alignItems: 'center', borderRadius: 10, backgroundColor: INK },
  buttonQuiet: { backgroundColor: 'transparent', borderWidth: 1, borderColor: INK },
  buttonText: { fontSize: 17, fontWeight: '600', color: 'white' },
  buttonTextQuiet: { color: INK },
  dim: { opacity: 0.6 },
});
