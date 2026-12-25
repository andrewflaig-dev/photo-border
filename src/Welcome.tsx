import { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { EXAMPLES } from './examples';
import { readLastExample, writeLastExample } from './lastExample';
import { shuffledOrder } from './order';
import { Stage } from './Stage';
import { BOLD, REGULAR, SAGE, WHITE } from './theme';

const SHOW_FOR = 6000;
const FADE = 700;

/** Two layers take turns: one shows the current photo while the other loads the next, so only two are in memory. */
type Show = { step: number; layers: [number, number] };

const next = ({ step, layers }: Show): Show => ({ step: step + 1, layers: withLayer(layers, step + 1) });
const preload = ({ step, layers }: Show): Show => ({ step, layers: withLayer(layers, step + 1) });
const withLayer = (layers: Show['layers'], step: number): Show['layers'] => (step % 2 === 0 ? [step, layers[1]] : [layers[0], step]);

/**
 * The start screen, with example photos that take turns in a new random order each time the app opens.
 * It stays loaded behind the editor, and `active` is false while it is covered. Coming back to it
 * moves on to the next example.
 */
export function Welcome({ active }: { active: boolean }) {
  const [order] = useState(() => {
    const last = readLastExample();
    return shuffledOrder(EXAMPLES.length, EXAMPLES.findIndex(({ title }) => title === last));
  });
  const [show, setShow] = useState<Show>({ step: 0, layers: [0, 1] });
  const opacities = useRef([new Animated.Value(1), new Animated.Value(0)]).current;
  const at = (step: number) => EXAMPLES[order[step % order.length]];

  useEffect(() => writeLastExample(EXAMPLES[order[0]].title), [order]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setShow(next), SHOW_FOR);
    return () => {
      clearInterval(timer);
      setShow(next);
    };
  }, [active]);

  useEffect(() => {
    const fade = Animated.parallel(
      opacities.map((opacity, i) => Animated.timing(opacity, { toValue: i === show.step % 2 ? 1 : 0, duration: FADE, useNativeDriver: true }))
    );
    fade.start(({ finished }) => finished && setShow(preload));
    return () => fade.stop();
  }, [show.step, opacities]);

  const example = at(show.step);
  return (
    <View style={styles.screen} accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>
      <Stage>
        {(box) => {
          const size = Math.min(box.width, box.height);
          return (
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`${example.description}, printed with a white border`}
            style={[styles.paper, { width: size, height: size }]}>
            {show.layers.map((step, i) => (
              <Animated.Image key={i} source={at(step).image} style={[styles.photo, { width: size, height: size, opacity: opacities[i] }]} />
            ))}
          </View>
          );
        }}
      </Stage>
      <View style={styles.words}>
        <Pressable onPress={() => Linking.openURL(example.link)} accessibilityRole="link" style={styles.credit}>
          <Text style={styles.creditText}>{example.title}</Text>
          <Text style={styles.creditText}>Photo by {example.photographer}, CC BY 2.0, edited</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          Photo Border
        </Text>
        <Text style={styles.intro}>Put a white border on your photos and save them all in the same shape and size.</Text>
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
