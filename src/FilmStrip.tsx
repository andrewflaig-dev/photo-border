import { Canvas, DiscretePathEffect, Path } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { FlatList, Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

const FRAME = 56;
const CELL = 76;
const HOLES = [0, 1, 2, 3, 4, 5];

// A loop drawn by hand: it starts high, wobbles, and overshoots where it closes.
const LOOP = 'M 50 5 C 26 0 5 10 4 33 C 3 56 20 65 41 64 C 62 63 73 51 72 31 C 71 13 55 4 33 7';

type Photo = { id: string; uri: string };

export function FilmStrip(props: { photos: Photo[]; selectedId: string; onSelect: (id: string) => void }) {
  const { width } = useWindowDimensions();
  const blanks = Math.max(1, Math.ceil(width / CELL) - props.photos.length);
  return (
    <FlatList
      horizontal
      data={props.photos}
      extraData={props.selectedId}
      keyExtractor={(photo) => photo.id}
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
      contentContainerStyle={styles.lead}
      renderItem={({ item, index }) => (
        <Pressable
          onPress={() => props.onSelect(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`Show photo ${index + 1}`}
          accessibilityState={{ selected: item.id === props.selectedId }}>
          <Frame number={index + 1} circled={item.id === props.selectedId}>
            <Image source={{ uri: item.uri }} style={styles.fill} resizeMode="contain" />
          </Frame>
        </Pressable>
      )}
      // Unexposed film, so the strip always runs off the edge of the screen.
      ListFooterComponent={
        <View style={styles.blanks}>
          {Array.from({ length: blanks }, (_, i) => (
            <Frame key={i} number={props.photos.length + i + 1} />
          ))}
        </View>
      }
    />
  );
}

export function Frame({ number, circled, children }: { number: number; circled?: boolean; children?: ReactNode }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.edge} allowFontScaling={false}>
        {number}
      </Text>
      <Holes />
      <View style={styles.window}>
        <View style={styles.frame}>{children}</View>
        {circled && (
          <Canvas style={styles.pencil} pointerEvents="none">
            <Path path={LOOP} color={PENCIL} style="stroke" strokeWidth={3} strokeCap="round" strokeJoin="round">
              <DiscretePathEffect length={4} deviation={0.7} />
            </Path>
          </Canvas>
        )}
      </View>
      <Holes />
      <Text style={[styles.edge, styles.half]} allowFontScaling={false}>
        {number}A
      </Text>
    </View>
  );
}

function Holes() {
  return (
    <View style={styles.holes}>
      {HOLES.map((i) => (
        <View key={i} style={styles.hole} />
      ))}
    </View>
  );
}

export const WALL = '#2a2725';
export const PENCIL = '#e5452b';
export const EDGE_PRINT = '#e9a94b';
export const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

const styles = StyleSheet.create({
  strip: { flexGrow: 0, backgroundColor: '#0f0d0c' },
  lead: { paddingLeft: 12 },
  blanks: { flexDirection: 'row' },
  fill: { width: '100%', height: '100%' },
  cell: { width: CELL, paddingVertical: 4, backgroundColor: '#0f0d0c' },
  edge: { fontFamily: MONO, fontSize: 10, lineHeight: 12, color: EDGE_PRINT, paddingHorizontal: 10 },
  half: { textAlign: 'right' },
  holes: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 2 },
  hole: { width: 7, height: 5, borderRadius: 1.5, backgroundColor: WALL },
  window: { height: 70, alignItems: 'center', justifyContent: 'center' },
  frame: { width: FRAME, height: FRAME, backgroundColor: '#1b1816' },
  pencil: { position: 'absolute', left: 0, top: 0, width: CELL, height: 70 },
});
