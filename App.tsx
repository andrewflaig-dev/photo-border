import { NationalPark_500Medium } from '@expo-google-fonts/national-park/500Medium';
import { NationalPark_700Bold } from '@expo-google-fonts/national-park/700Bold';
import { useFonts } from 'expo-font';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useState } from 'react';
import { FlatList, Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { LOOKS } from './src/looks';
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
      <StatusBar style="dark" />
      <SquarePhotos />
    </SafeAreaProvider>
  );
}

function SquarePhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [border, setBorder] = useState(BORDERS[0].value);
  const [look, setLook] = useState(LOOKS[0]);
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
          const bytes = await makeSquare(photo.uri, border, look);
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
        <Text style={[styles.message, !selected && styles.messageOnPhoto]} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
      <Pressable
        onPress={selected ? saveAll : choosePhotos}
        disabled={saving}
        accessibilityRole="button"
        style={({ pressed }) => [styles.sign, (pressed || saving) && styles.signPressed]}>
        <Text style={styles.signText}>{saving ? 'Saving…' : selected ? `Save ${plural(photos.length)}` : 'Choose photos'}</Text>
      </Pressable>
    </View>
  );

  if (!selected) {
    return (
      <ImageBackground source={require('./assets/blue-ridge.jpg')} style={styles.screen} imageStyle={styles.fill} resizeMode="cover">
        <SafeAreaView style={styles.screen}>
          <View style={styles.welcome}>
            <Text style={styles.title} accessibilityRole="header">
              Square Photos
            </Text>
            <Text style={styles.intro}>White borders and old-time color for the pictures you already have</Text>
          </View>
          {footer}
        </SafeAreaView>
      </ImageBackground>
    );
  }

  return (
    <ImageBackground source={require('./assets/paper.jpg')} style={styles.screen} imageStyle={styles.fill} resizeMode="repeat">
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
            <View style={styles.lifted}>
              <Print photo={preview} border={border} look={look} size={size} label={`Photo ${selectedIndex + 1}, ${look.label}`} />
            </View>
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
                <Image source={{ uri: item.uri }} style={styles.thumbPhoto} resizeMode="contain" />
              </Pressable>
            )}
          />
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.looks}>
          {LOOKS.map((option) => (
            <Pressable
              key={option.id}
              disabled={saving}
              onPress={() => setLook(option)}
              accessibilityRole="button"
              accessibilityLabel={`${option.label} look`}
              accessibilityState={{ selected: option.id === look.id }}
              style={styles.look}>
              <View style={[styles.lookPhoto, option.id === look.id && styles.chosen]}>
                <Print photo={preview} border={0.05} look={option} size={64} />
              </View>
              <Text style={[styles.lookText, option.id === look.id && styles.on]}>{option.label}</Text>
            </Pressable>
          ))}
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
              <Text style={[styles.lookText, border === value && styles.on]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {footer}
      </SafeAreaView>
    </ImageBackground>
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

// Walnut and cream are the colors of a routed wood park sign; the paper is an old album page.
const WALNUT = '#4a3222';
const CREAM = '#f6ecd6';
const INK = '#33271d';
const FADED_INK = '#66543f';
const REGULAR = 'NationalPark_500Medium';
const BOLD = 'NationalPark_700Bold';

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { width: '100%', height: '100%' },
  dim: { opacity: 0.5 },
  on: { color: INK, fontFamily: BOLD },
  chosen: { borderColor: WALNUT },

  welcome: { flex: 1, paddingHorizontal: 24, paddingTop: 56 },
  title: { fontFamily: BOLD, fontSize: 46, lineHeight: 50, color: INK, maxWidth: 260 },
  intro: { fontFamily: REGULAR, fontSize: 19, lineHeight: 27, color: INK, marginTop: 16, maxWidth: 300 },

  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: 20 },
  barActions: { flexDirection: 'row', gap: 24 },
  count: { fontFamily: REGULAR, fontSize: 17, color: FADED_INK },
  textButton: { minHeight: 44, justifyContent: 'center' },
  textButtonText: { fontFamily: REGULAR, fontSize: 17, color: INK },

  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lifted: { boxShadow: '0 2px 10px rgba(51, 39, 29, 0.28)' },

  strip: { flexGrow: 0 },
  stripContent: { gap: 6, paddingHorizontal: 20, paddingVertical: 8 },
  thumb: { width: 48, height: 48, padding: 2, backgroundColor: 'white', borderWidth: 2, borderColor: 'white' },
  thumbPhoto: { width: '100%', height: '100%' },

  looks: { flexGrow: 1, justifyContent: 'space-between', gap: 12, paddingHorizontal: 20, paddingTop: 8 },
  look: { alignItems: 'center', gap: 4 },
  lookPhoto: { padding: 1, borderWidth: 2, borderColor: 'transparent' },
  lookText: { fontFamily: REGULAR, fontSize: 15, color: FADED_INK },

  borders: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  label: { fontFamily: REGULAR, fontSize: 15, color: FADED_INK, marginRight: 'auto' },
  border: { minHeight: 44, minWidth: 76, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent' },
  borderOn: { borderColor: WALNUT },

  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16, gap: 12 },
  message: { fontFamily: REGULAR, fontSize: 16, lineHeight: 22, color: INK },
  messageOnPhoto: { color: CREAM },
  sign: { minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: 6, backgroundColor: WALNUT, borderWidth: 2, borderColor: CREAM },
  signPressed: { backgroundColor: '#5d4230' },
  signText: { fontFamily: BOLD, fontSize: 20, color: CREAM },
});
