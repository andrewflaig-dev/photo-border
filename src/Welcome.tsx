import { useEffect, useReducer, useRef, useState } from 'react';
import { Animated, type ImageSourcePropType, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { EXAMPLES } from './examples';
import { shuffledOrder } from './order';
import { recall, remember } from './remember';
import { rotate, START } from './rotation';
import { Stage } from './Stage';
import { BOLD, REGULAR, SAGE, WHITE } from './theme';

const SHOW_FOR = 6000;
const FADE = 700;
const TRY_ANOTHER_AFTER = 2000;
const PRIVACY = 'https://github.com/andrewflaig-dev/photo-border/blob/main/PRIVACY.md';

type ExampleProps = { image: ImageSourcePropType; size: number; leaving: boolean; onLoad: () => void; onError: () => void };

/** One example print. When it is `leaving` it fades out, which uncovers the next one below it. */
function Example({ image, size, leaving, onLoad, onError }: ExampleProps) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!leaving) return;
    const fade = Animated.timing(opacity, { toValue: 0, duration: FADE, useNativeDriver: false });
    fade.start();
    return () => fade.stop();
  }, [leaving, opacity]);
  return <Animated.Image source={image} onLoad={onLoad} onError={onError} fadeDuration={0} style={[styles.photo, { width: size, height: size, opacity }]} />;
}

/**
 * The start screen, with example photos that take turns in a new random order each time the app opens.
 * It stays loaded behind the editor, and `active` is false while it is covered. Coming back to it
 * moves on to the next example.
 *
 * The prints are stacked with the next one under the current one. The next one only gets its turn once
 * it has loaded, and only a print on its way out ever fades, so the current photo can't go blank.
 */
export function Welcome({ active }: { active: boolean }) {
  const [order] = useState(() => {
    const last = recall('last-example');
    return shuffledOrder(EXAMPLES.length, EXAMPLES.findIndex(({ title }) => title === last));
  });
  const [{ current, next, leaving }, dispatch] = useReducer(rotate, START);
  const at = (n: number) => EXAMPLES[order[n % order.length]];

  useEffect(() => remember('last-example', EXAMPLES[order[0]].title), [order]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => dispatch({ type: 'turn' }), SHOW_FOR);
    return () => clearInterval(timer);
  }, [active, current]);

  // Moves on while the editor covers this, so there is another photo when it closes.
  useEffect(() => {
    if (!active) dispatch({ type: 'turn' });
  }, [active]);

  // A little after the fade is over, the old print is taken away.
  useEffect(() => {
    if (leaving === null) return;
    const timer = setTimeout(() => dispatch({ type: 'faded' }), FADE + 300);
    return () => clearTimeout(timer);
  }, [leaving]);

  // Waits before trying another, or it would race through every photo while the connection is gone.
  const failed = (photo: number) => setTimeout(() => dispatch({ type: 'failed', photo }), TRY_ANOTHER_AFTER);

  const example = at(current);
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
              {[next, current, ...(leaving === null ? [] : [leaving])].map((n) => (
                <Example
                  key={n}
                  image={at(n).image}
                  size={size}
                  leaving={n === leaving}
                  onLoad={() => dispatch({ type: 'loaded', photo: n })}
                  onError={() => failed(n)}
                />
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
        <Text style={styles.intro}>Matching borders for your whole photo grid. Edit your photos together and save them all at once.</Text>
        <Pressable onPress={() => Linking.openURL(PRIVACY)} accessibilityRole="link" style={styles.credit}>
          <Text style={styles.creditText}>Privacy policy</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Gray, not white, so a photo that is still loading doesn't look like a blank print.
  paper: { backgroundColor: '#dfe2db' },
  photo: { position: 'absolute' },
  words: { paddingHorizontal: 20, paddingBottom: 0 },
  credit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  creditText: { fontFamily: REGULAR, fontSize: 13, lineHeight: 18, color: SAGE },
  title: { fontFamily: BOLD, fontSize: 32, lineHeight: 38, color: WHITE, marginTop: 20 },
  intro: { fontFamily: REGULAR, fontSize: 17, lineHeight: 24, color: WHITE, marginTop: 8, maxWidth: 330 },
});
