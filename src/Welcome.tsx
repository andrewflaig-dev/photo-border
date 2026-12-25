import { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { EXAMPLES } from './examples';
import { Stage } from './Stage';
import { BOLD, REGULAR, SAGE, WHITE } from './theme';

const SHOW_FOR = 6000;
const FADE = 700;

/**
 * The start screen, with example photos that take turns. It stays loaded behind the editor,
 * and `active` is false while it is covered. Coming back to it moves on to the next example.
 */
export function Welcome({ active }: { active: boolean }) {
  const [current, setCurrent] = useState(0);
  const opacities = useRef(EXAMPLES.map((_, i) => new Animated.Value(i === 0 ? 1 : 0))).current;

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setCurrent((i) => (i + 1) % EXAMPLES.length), SHOW_FOR);
    return () => {
      clearInterval(timer);
      setCurrent((i) => (i + 1) % EXAMPLES.length);
    };
  }, [active]);

  useEffect(() => {
    const fade = Animated.parallel(
      opacities.map((opacity, i) => Animated.timing(opacity, { toValue: i === current ? 1 : 0, duration: FADE, useNativeDriver: true }))
    );
    fade.start();
    return () => fade.stop();
  }, [current, opacities]);

  const example = EXAMPLES[current];
  return (
    <View style={styles.screen} accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>
      <Stage>
        {(size) => (
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`${example.description}, printed with a white border`}
            style={[styles.paper, { width: size, height: size }]}>
            {EXAMPLES.map(({ image, title }, i) => (
              <Animated.Image key={title} source={image} style={[styles.photo, { width: size, height: size, opacity: opacities[i] }]} />
            ))}
          </View>
        )}
      </Stage>
      <View style={styles.words}>
        <Pressable onPress={() => Linking.openURL(example.link)} accessibilityRole="link" style={styles.credit}>
          <Text style={styles.creditText}>{example.title}</Text>
          <Text style={styles.creditText}>Photo by {example.photographer}, CC BY 2.0, edited</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          Photo Border
        </Text>
        <Text style={styles.intro}>Put a white border on your photos and save them all as the same size square.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  paper: { backgroundColor: 'white' },
  photo: { position: 'absolute' },
  words: { paddingHorizontal: 20, paddingBottom: 12 },
  credit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  creditText: { fontFamily: REGULAR, fontSize: 13, lineHeight: 18, color: SAGE },
  title: { fontFamily: BOLD, fontSize: 32, lineHeight: 38, color: WHITE, marginTop: 20 },
  intro: { fontFamily: REGULAR, fontSize: 17, lineHeight: 24, color: WHITE, marginTop: 8, maxWidth: 330 },
});
