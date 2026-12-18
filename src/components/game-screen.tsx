import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouncy } from '@/components/bouncy';
import { CalmBreak } from '@/components/calm-break';
import { Pic } from '@/components/pic';
import { Txt } from '@/components/txt';
import { Colors, MIN_TAP, Spacing, gradient, mix, raised } from '@/constants/theme';
import { abandonSpeech, stopMusic } from '@/lib/audio';
import { activeStep, leaveStep, usePath } from '@/lib/path';
import { GAMES } from '@/content/learning';

type Props = {
  title: string;
  /** Soft background color for this game. */
  background: string;
  /** Says the current instruction again. */
  onRepeat?: () => void;
  /** Stars earned so far in this round, out of `total`. */
  progress?: { done: number; total: number };
  /** The current level, shown as a small badge from 1 up. */
  level?: number;
  /** Offer a breathing break when fingers mash the screen. Off where fast tapping is the point. */
  calm?: boolean;
  children: ReactNode;
};

/** The frame every game sits in: a big Home button, the title, a "say it again" button and stars. */
export function GameScreen({ title, background, onRepeat, progress, level, calm = true, children }: Props) {
  const insets = useSafeAreaInsets();
  const leaving = useRef(false);

  // When the game closes (Home button or a swipe back), drop anything still waiting on the voice,
  // so a celebration or the next question can't play after the child has left. Leaving a path
  // step early doesn't finish it.
  useEffect(() => {
    // Games play their own sounds: the menu melody stops while one is open.
    stopMusic();
    return () => {
      abandonSpeech();
      leaveStep();
    };
  }, []);
  // Opened from the daily path: show the day's steps, so she sees this one and what comes next.
  const [step] = useState(activeStep);
  const path = usePath();

  return (
    <View style={[styles.screen, gradient(mix(background, Colors.background, 0.6), mix(background, Colors.background, 0.35), 180), { paddingTop: insets.top + Spacing.sm }]}>
      <View style={[styles.bar, { paddingLeft: insets.left + Spacing.md, paddingRight: insets.right + Spacing.md }]}>
        <Bouncy
          accessibilityLabel="Go home"
          style={styles.round}
          onPress={() => {
            // Ignore extra taps while the screen closes, or a second tap would go back too far.
            if (leaving.current) return;
            leaving.current = true;
            abandonSpeech();
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}>
          <Pic name="house" size={38} />
        </Bouncy>
        <View style={styles.middle}>
          <View style={styles.titleRow}>
            <Txt size={24} weight="heavy" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
              {title}
            </Txt>
            {level !== undefined ? (
              <View style={styles.level}>
                <Txt size={13} weight="heavy" color={Colors.white}>
                  Level {level + 1}
                </Txt>
              </View>
            ) : null}
          </View>
          {progress ? (
            <View style={styles.stars}>
              {Array.from({ length: progress.total }, (_, i) => (
                <Pic key={i} name="star" size={20} style={{ opacity: i < progress.done ? 1 : 0.2 }} />
              ))}
            </View>
          ) : null}
        </View>
        {onRepeat ? (
          <Bouncy accessibilityLabel="Hear it again" style={styles.round} onPress={onRepeat} sound={false}>
            <Pic name="speaker" size={36} />
          </Bouncy>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>
      {step ? (
        <View style={styles.steps} accessible accessibilityLabel="Today's path">
          {path.plan.map((id, i) => {
            const done = path.done.includes(id);
            const now = id === step;
            return (
              <View key={id} style={styles.stepRow}>
                {i > 0 && <View style={[styles.stepLine, done && styles.stepLineDone]} />}
                <View style={[styles.stepDot, now && styles.stepNow, done && styles.stepDone]}>
                  <Pic name={done ? 'check' : GAMES.find((g) => g.id === id)?.picture ?? 'star'} size={now ? 28 : 22} style={!now && !done ? styles.stepLater : undefined} />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
      <View style={[styles.body, { paddingBottom: insets.bottom + Spacing.sm, paddingLeft: insets.left, paddingRight: insets.right }]}>
        <CalmBreak enabled={calm}>{children}</CalmBreak>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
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
  spacer: { width: MIN_TAP },
  middle: { flex: 1, alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, maxWidth: '100%' },
  title: { flexShrink: 1 },
  level: { backgroundColor: Colors.brand, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  stars: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  body: { flex: 1 },
  steps: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', marginTop: Spacing.xs, paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,248,232,0.85)' },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  stepLine: { width: 14, height: 3, borderRadius: 2, backgroundColor: 'rgba(59,47,38,0.2)' },
  stepLineDone: { backgroundColor: Colors.green },
  stepDot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  stepNow: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: Colors.ink },
  stepDone: { backgroundColor: '#E3F6E8' },
  stepLater: { opacity: 0.45 },
});
