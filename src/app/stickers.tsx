import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouncy } from '@/components/bouncy';
import { Pic } from '@/components/pic';
import { Colors, MIN_TAP, Radius, Spacing, raised } from '@/constants/theme';
import { say } from '@/content/learning';
import { speak } from '@/lib/audio';
import { usePath } from '@/lib/path';
import { useMenuMusic } from '@/hooks/use-menu-music';

/**
 * The sticker book: one sticker for each finished daily path, kept for good. It only grows: a
 * missed day takes nothing away. Tapping a sticker says its name. A few empty spots show where the
 * next stickers will go.
 */
export default function Stickers() {
  useMenuMusic();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { stickers } = usePath();
  const columns = width >= 700 ? 5 : 3;
  const sidePadding = Spacing.md + Math.max(insets.left, insets.right);
  const contentWidth = Math.min(width, 900) - sidePadding * 2;
  const size = (contentWidth - Spacing.md * (columns - 1)) / columns;
  // Always a row of empty spots to fill next.
  const spots = Math.ceil((stickers.length + 1) / columns) * columns;

  useEffect(() => {
    speak(say.line('stickersIntro'));
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + Spacing.sm }]}>
      <View style={[styles.bar, { paddingHorizontal: sidePadding }]}>
        <Bouncy accessibilityLabel="Back to today's path" style={styles.round} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <Pic name="house" size={38} />
        </Bouncy>
        <Pic name="books" size={48} />
        <Bouncy accessibilityLabel="Hear it again" sound={false} style={styles.round} onPress={() => speak(say.line('stickersIntro'))}>
          <Pic name="speaker" size={34} />
        </Bouncy>
      </View>
      <ScrollView contentContainerStyle={[styles.grid, { gap: Spacing.md, paddingHorizontal: sidePadding, paddingBottom: insets.bottom + Spacing.lg }]}>
        {Array.from({ length: spots }, (_, i) => {
          const sticker = stickers[i];
          return sticker ? (
            <Animated.View key={i} entering={ZoomIn.delay(i * 40).springify()}>
              <Bouncy
                accessibilityLabel={sticker.name}
                sound={false}
                style={[styles.spot, styles.filled, { width: size, height: size, transform: [{ rotate: `${(i % 3) * 4 - 4}deg` }] }]}
                onPress={() => speak(say.picture(sticker.name))}>
                <Pic name={sticker.name} size={size * 0.66} />
              </Bouncy>
            </Animated.View>
          ) : (
            <View key={i} style={[styles.spot, styles.empty, { width: size, height: size }]} />
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: Spacing.md },
  round: {
    width: MIN_TAP,
    height: MIN_TAP,
    borderRadius: MIN_TAP / 2,
    backgroundColor: '#FFF8E8',
    borderWidth: 2.5,
    borderColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...raised(Colors.ink, 3),
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignSelf: 'center' },
  spot: { borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  filled: { backgroundColor: '#FFF1B8', borderWidth: 2.5, borderColor: Colors.ink },
  empty: { borderWidth: 3, borderStyle: 'dashed', borderColor: 'rgba(59,47,38,0.25)' },
});
