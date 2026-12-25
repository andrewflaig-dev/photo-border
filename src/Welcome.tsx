import { useEffect, useRef, useState } from 'react';
import { Animated, type ImageSourcePropType, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { EXAMPLES } from './examples';
import { readLastExample, writeLastExample } from './lastExample';
import { shuffledOrder } from './order';
import { Stage } from './Stage';
import { BOLD, REGULAR, SAGE, WHITE } from './theme';

const SHOW_FOR = 6000;
const FADE = 700;
const PRIVACY = 'https://github.com/andrewflaig-dev/photo-border/blob/main/PRIVACY.md';

/** One example print. When it is `leaving` it fades out, which uncovers the next one below it. */
function Example({ image, size, leaving }: { image: ImageSourcePropType; size: number; leaving: boolean }) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!leaving) return;
    const fade = Animated.timing(opacity, { toValue: 0, duration: FADE, useNativeDriver: false });
    fade.start();
    return () => fade.stop();
  }, [leaving, opacity]);
  return <Animated.Image source={image} fadeDuration={0} style={[styles.photo, { width: size, height: size, opacity }]} />;
}

/**
 * The start screen, with example photos that take turns in a new random order each time the app opens.
 * It stays loaded behind the editor, and `active` is false while it is covered. Coming back to it
 * moves on to the next example.
 *
 * The prints are stacked with the next one, already loaded, under the current one. Only a print that
 * is on its way out ever fades, so the current photo can't get stuck invisible.
 */
export function Welcome({ active }: { active: boolean }) {
  const [order] = useState(() => {
    const last = readLastExample();
    return shuffledOrder(EXAMPLES.length, EXAMPLES.findIndex(({ title }) => title === last));
  });
  const [step, setStep] = useState(0);
  const [settled, setSettled] = useState(0);
  const at = (step: number) => EXAMPLES[order[step % order.length]];

  useEffect(() => writeLastExample(EXAMPLES[order[0]].title), [order]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setStep((n) => n + 1), SHOW_FOR);
    return () => {
      clearInterval(timer);
      setStep((n) => n + 1);
    };
  }, [active]);

  // Once the fade is over, the old print is taken away.
  useEffect(() => {
    const timer = setTimeout(() => setSettled(step), FADE);
    return () => clearTimeout(timer);
  }, [step]);

  const example = at(step);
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
              {[step + 1, step, ...(settled < step ? [step - 1] : [])].map((n) => (
                <Example key={n} image={at(n).image} size={size} leaving={n < step} />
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
        <Pressable onPress={() => Linking.openURL(PRIVACY)} accessibilityRole="link" style={styles.credit}>
          <Text style={styles.creditText}>Privacy policy</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  paper: { backgroundColor: 'white' },
  photo: { position: 'absolute' },
  words: { paddingHorizontal: 20, paddingBottom: 0 },
  credit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  creditText: { fontFamily: REGULAR, fontSize: 13, lineHeight: 18, color: SAGE },
  title: { fontFamily: BOLD, fontSize: 32, lineHeight: 38, color: WHITE, marginTop: 20 },
  intro: { fontFamily: REGULAR, fontSize: 17, lineHeight: 24, color: WHITE, marginTop: 8, maxWidth: 330 },
});
