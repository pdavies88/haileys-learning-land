import { Image } from 'expo-image';
import { Redirect, router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ZoomIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouncy } from '@/components/bouncy';
import { Fox } from '@/components/fox';
import { Pic } from '@/components/pic';
import { Txt } from '@/components/txt';
import { Colors, MIN_TAP, Radius, Spacing, cardShadow, raised } from '@/constants/theme';
import { GAMES, say } from '@/content/learning';
import { speak } from '@/lib/audio';
import { cheered, nextStep, pathDone, refreshDay, startStep, usePath } from '@/lib/path';
import { useMenuMusic } from '@/hooks/use-menu-music';

const LOGO_RATIO = 1024 / 768;
const gameOf = (id: string) => GAMES.find((g) => g.id === id)!;

// The fox says hello once each time the app opens, not every time she comes back to this page.
let greeted = false;

/** Breathes gently, to show which stop is next. Still when the device asks for less motion. */
function Pulse({ active, children }: { active: boolean; children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!active || reduceMotion) {
      cancelAnimation(scale);
      scale.set(1);
      return;
    }
    scale.set(withRepeat(withSequence(withTiming(1.07, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })), -1));
  }, [active, reduceMotion, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/**
 * Home is today's path. The fox shows a few short games in the same order every day (a warm-up,
 * one or two learning games, then breathing) and one big Go button for the next one. Nothing to
 * choose and nothing to read. Finishing the path gives a surprise sticker for the sticker book;
 * then the full game list opens (or any time, if a grown-up allows it). Nothing resets and nothing
 * is lost on a missed day.
 */
export default function Home() {
  useMenuMusic();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const path = usePath();
  const next = nextStep(path);
  const done = pathDone(path);
  const sidePadding = Spacing.md + Math.max(insets.left, insets.right);
  const contentWidth = Math.min(width, 760) - sidePadding * 2;
  const stop = Math.min(96, (contentWidth - Spacing.sm * (path.plan.length - 1)) / path.plan.length - 12);
  const todaysSticker = path.stickers.find((s) => s.day === path.day);
  const freePlayOpen = done || path.settings.freePlayBeforePath;

  useFocusEffect(
    useCallback(() => {
      refreshDay();
    }, []),
  );

  // Greet once per launch; after a step, cheer for it and say what comes next.
  useEffect(() => {
    if (path.justFinished) {
      const remaining = path.plan.filter((id) => !path.done.includes(id));
      speak(say.line(remaining.length === 0 ? 'pathDone' : remaining.length === 1 ? 'pathLast' : 'pathNext'));
      cheered();
      greeted = true;
      return;
    }
    if (greeted || !path.settings.welcomed) return;
    greeted = true;
    speak(say.line(done ? 'pathSeeYou' : 'pathHello'));
  }, [path.justFinished, path.plan, path.done, done, path.settings.welcomed]);

  // The very first launch starts with the fox's welcome.
  if (!path.settings.welcomed) return <Redirect href={'/welcome' as Href} />;
  const name = path.settings.childName;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.sm, paddingBottom: insets.bottom + Spacing.lg, paddingHorizontal: sidePadding }]}>
      <View style={[styles.top, { width: contentWidth }]}>
        <Bouncy accessibilityLabel="Sticker book" sound={false} style={styles.round} onPress={() => router.push('/stickers' as Href)}>
          <Pic name="books" size={34} />
          {path.stickers.length > 0 && (
            <View style={styles.badge}>
              <Txt size={13} weight="heavy" color={Colors.white}>
                {path.stickers.length}
              </Txt>
            </View>
          )}
        </Bouncy>
        <Image
          source={require('@/assets/images/logo.png')}
          style={{ width: Math.min(contentWidth - MIN_TAP * 2 - Spacing.md * 2, 300), aspectRatio: LOGO_RATIO }}
          contentFit="contain"
          accessible
          accessibilityLabel="Hailey's Learning Land"
        />
        <Bouncy accessibilityLabel="Hear it again" sound={false} style={styles.round} onPress={() => speak(say.line(done ? 'pathSeeYou' : 'pathHello'))}>
          <Pic name="speaker" size={32} />
        </Bouncy>
      </View>

      <View style={[styles.card, { width: contentWidth }]}>
        {name ? (
          <Txt size={26} weight="heavy" numberOfLines={1} adjustsFontSizeToFit>
            Hi, {name}!
          </Txt>
        ) : null}
        <View style={styles.fox}>
          <Fox pose={done || path.justFinished ? 'cheer' : 'wave'} size={84} />
          <View style={styles.bubble}>
            {done ? (
              <Pic name="sparkles" size={36} />
            ) : (
              <>
                <Pic name="star" size={28} />
                <Txt size={22} weight="heavy">
                  {path.done.length} / {path.plan.length}
                </Txt>
              </>
            )}
          </View>
        </View>

        {/* The path: every stop as a picture, in order, so she can see the whole routine. */}
        <View style={styles.path}>
          {path.plan.map((id, i) => {
            const isDone = path.done.includes(id);
            const isNext = id === next;
            const size = isNext ? stop + 10 : stop;
            return (
              <View key={id} style={styles.stopRow}>
                {i > 0 && <View style={[styles.trail, isDone && styles.trailDone]} />}
                <Pulse active={isNext}>
                  <Bouncy
                    accessibilityLabel={`${gameOf(id).title}${isDone ? ', done' : ''}`}
                    disabled={!isNext}
                    onPress={() => startStep(id)}
                    style={[
                      styles.stop,
                      { width: size, height: size, borderRadius: size / 2, backgroundColor: isDone ? '#E3F6E8' : '#FFF8E8' },
                      isNext && styles.stopNext,
                      !isDone && !isNext && styles.stopLater,
                    ]}>
                    <Pic name={gameOf(id).picture} size={size * 0.58} />
                    {isDone && (
                      <Animated.View entering={id === path.justFinished ? ZoomIn.springify() : undefined} style={styles.check}>
                        <Pic name="check" size={26} />
                      </Animated.View>
                    )}
                  </Bouncy>
                </Pulse>
              </View>
            );
          })}
        </View>

        {next ? (
          <Bouncy accessibilityLabel={`Go: ${gameOf(next).title}`} sound={false} style={styles.go} onPress={() => startStep(next)}>
            <Txt size={30} weight="heavy" color={Colors.white}>
              Go!
            </Txt>
            <View style={styles.goPic}>
              <Pic name={gameOf(next).picture} size={40} />
            </View>
          </Bouncy>
        ) : (
          <Animated.View entering={ZoomIn.springify()} style={styles.finished}>
            {todaysSticker && (
              <Bouncy accessibilityLabel="Your sticker for today" sound={false} style={styles.sticker} onPress={() => router.push('/stickers' as Href)}>
                <Pic name={todaysSticker.name} size={96} />
              </Bouncy>
            )}
            <Txt size={24} weight="heavy" style={styles.center}>
              All done for today!
            </Txt>
          </Animated.View>
        )}
      </View>

      <Bouncy
        accessibilityLabel={freePlayOpen ? 'All games' : 'All games, after the path'}
        sound={false}
        style={[styles.more, !freePlayOpen && styles.moreLocked]}
        onPress={() => (freePlayOpen ? router.push('/play' as Href) : speak(say.line('pathFirst')))}>
        <Pic name={freePlayOpen ? 'puzzle' : 'lock'} size={30} />
        <Txt size={20} weight="heavy" color={freePlayOpen ? Colors.text : Colors.textSoft}>
          All games
        </Txt>
      </Bouncy>

      <Bouncy accessibilityLabel="For grown-ups" style={styles.grownUps} onPress={() => router.push('/grown-ups')}>
        <Pic name="lock" size={20} />
        <Txt size={16} weight="regular" color={Colors.textSoft}>
          Grown-ups
        </Txt>
      </Bouncy>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { alignItems: 'center', gap: Spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
  badge: { position: 'absolute', top: -6, right: -6, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.green, borderWidth: 2, borderColor: Colors.white },
  card: { alignItems: 'center', gap: Spacing.lg, padding: Spacing.lg, borderRadius: Radius.xl, backgroundColor: '#FFFDF7', borderWidth: 2.5, borderColor: Colors.ink, ...cardShadow },
  fox: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: 999, backgroundColor: Colors.brandSoft },
  path: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  stopRow: { flexDirection: 'row', alignItems: 'center' },
  trail: { width: 12, height: 6, borderRadius: 3, marginHorizontal: 2, backgroundColor: 'rgba(59,47,38,0.18)' },
  trailDone: { backgroundColor: Colors.green },
  stop: { alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: 'rgba(59,47,38,0.35)' },
  stopNext: { borderColor: Colors.ink, borderWidth: 3.5, ...raised(Colors.ink, 4) },
  stopLater: { opacity: 0.5 },
  check: { position: 'absolute', right: -4, bottom: -4 },
  go: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingLeft: Spacing.xl, paddingRight: Spacing.md, height: 84, borderRadius: 42, backgroundColor: '#3F8F5A', borderWidth: 2.5, borderColor: Colors.ink, ...raised(Colors.ink, 5) },
  goPic: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,248,232,0.95)' },
  finished: { alignItems: 'center', gap: Spacing.sm },
  sticker: { width: 132, height: 132, borderRadius: 66, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF1B8', borderWidth: 3, borderColor: Colors.ink, transform: [{ rotate: '-6deg' }] },
  center: { textAlign: 'center' },
  more: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg, height: 64, borderRadius: 32, backgroundColor: '#FFF8E8', borderWidth: 2.5, borderColor: Colors.ink, ...raised(Colors.ink, 3) },
  moreLocked: { opacity: 0.7, borderColor: 'rgba(59,47,38,0.4)' },
  grownUps: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, borderRadius: 999, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.line },
});
