import { useEffect, useState } from 'react';
import { BackHandler, FlatList, Image, PixelRatio, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { fillScale, PROFILE, type Size } from './geometry';
import { loadPhoto } from './loadPhoto';
import { makePreview } from './makePrint';
import { saveSettings, type Settings } from './settings';
import { REGULAR, SAGE, SPRUCE, WHITE } from './theme';

const COLUMNS = 3;
const GAP = 2;

// Finished tiles are kept as small JPEGs, so coming back after editing one photo is quick.
const KEEP = 60;
const recent = new Map<string, string>();

type Item = { id: string; uri: string; look: Settings };

/** One print, cropped the way a profile crops it: centered, and filling the tile. */
function Tile({ uri, look, size }: { uri: string; look: Settings; size: Size }) {
  const { paper, border, color, film } = look;
  const scale = fillScale(paper, size);
  const key = `${uri} ${scale} ${saveSettings(look)}`;
  const [drawn, setDrawn] = useState<{ key: string; picture: string | null } | null>(null);
  const picture = drawn?.key === key ? drawn.picture : recent.get(key);

  useEffect(() => {
    if (recent.has(key)) return;
    let active = true;
    loadPhoto(uri, 640, () => active)
      .then((photo) => {
        try {
          if (!active) return;
          const picture = makePreview(photo, paper, border, color, film, scale, Math.min(PixelRatio.get(), 2));
          recent.set(key, picture);
          if (recent.size > KEEP) recent.delete(recent.keys().next().value!);
          setDrawn({ key, picture });
        } finally {
          photo.image.dispose();
        }
      })
      .catch((error) => {
        if (!active) return;
        console.warn('Grid photo failed', error);
        setDrawn({ key, picture: null });
      });
    return () => {
      active = false;
    };
  }, [key]);

  const width = paper.width * scale;
  const height = paper.height * scale;
  return (
    <View style={[styles.tile, size]}>
      {picture && (
        <Image source={{ uri: picture }} fadeDuration={0} style={{ position: 'absolute', left: (size.width - width) / 2, top: (size.height - height) / 2, width, height }} />
      )}
      {picture === null && <Text style={styles.failed}>Can’t be opened</Text>}
    </View>
  );
}

/** Shows all the prints together, the way a profile page would. */
export function Grid({ items, onSelect, onClose }: { items: Item[]; onSelect: (id: string) => void; onClose: () => void }) {
  const window = useWindowDimensions();
  const width = Math.floor((Math.min(window.width, 640) - GAP * (COLUMNS - 1)) / COLUMNS);
  const size = { width, height: Math.round((width * PROFILE.height) / PROFILE.width) };
  const cropped = items.some(({ look }) => look.paper !== PROFILE);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  });

  return (
    <View style={styles.screen} accessibilityViewIsModal>
      <View style={styles.bar}>
        <Text style={styles.title} accessibilityRole="header">
          Your grid
        </Text>
        <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => [styles.done, pressed && styles.dim]}>
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>
        {cropped
          ? 'Profiles crop photos to 3:4, so some edges are cut off here. Use the 3:4 shape to keep them.'
          : 'How your photos look together on a profile. Tap one to edit it.'}
      </Text>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={COLUMNS}
        style={styles.list}
        contentContainerStyle={styles.rows}
        columnWrapperStyle={styles.row}
        renderItem={({ item, index }) => (
          <Pressable onPress={() => onSelect(item.id)} accessibilityRole="button" accessibilityLabel={`Edit photo ${index + 1}`}>
            <Tile uri={item.uri} look={item.look} size={size} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: SPRUCE },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: 20 },
  title: { fontFamily: REGULAR, fontSize: 17, color: SAGE },
  done: { minHeight: 44, justifyContent: 'center' },
  doneText: { fontFamily: REGULAR, fontSize: 17, color: WHITE },
  dim: { opacity: 0.5 },
  hint: { fontFamily: REGULAR, fontSize: 15, lineHeight: 21, color: WHITE, paddingHorizontal: 20, paddingBottom: 16 },
  list: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  rows: { gap: GAP },
  row: { gap: GAP },
  tile: { overflow: 'hidden', backgroundColor: '#dfe2db', justifyContent: 'center' },
  failed: { fontFamily: REGULAR, fontSize: 13, color: SPRUCE, textAlign: 'center' },
});
