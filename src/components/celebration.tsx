import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Pic } from '@/components/pic';
import { pause, playSfx } from '@/lib/audio';
import { celebrated } from '@/lib/path';

// Paper confetti in the storybook colours, with a few stars among it.
const PAPER = ['#C8607A', '#E8B84A', '#4F7CA8', '#4E9A5E', '#D0842E', '#8A6A9E'];
const STAR_EVERY = 6;

function Particle({ index, angle, distance, delay }: { index: number; angle: number; distance: number; delay: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) }));
  }, [progress, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value < 0.7 ? 1 : 1 - (progress.value - 0.7) / 0.3,
    transform: [
      { translateX: Math.cos(angle) * distance * progress.value },
      { translateY: Math.sin(angle) * distance * progress.value + 60 * progress.value * progress.value },
      { scale: 0.4 + progress.value * 0.8 },
      { rotate: `${progress.value * 220}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.particle, style]}>
      {index % STAR_EVERY === 0 ? (
        <Pic name="star" size={40} />
      ) : (
        <View style={[index % 2 ? styles.strip : styles.dot, { backgroundColor: PAPER[index % PAPER.length] }]} />
      )}
    </Animated.View>
  );
}

/**
 * A burst of paper confetti and stars with a success sound. Nothing is spoken: a child who moves
 * on quickly would otherwise hear praise for one game on the next screen. `celebrate(big)` bursts
 * at once and resolves once the burst has mostly played, so the next question doesn't land on top.
 */
export function useCelebration() {
  const [burst, setBurst] = useState<{ id: number; pieces: { angle: number; distance: number; delay: number }[] } | null>(
    null,
  );

  const celebrate = async (big = false) => {
    const count = big ? 30 : 18;
    const pieces = Array.from({ length: count }, (_, i) => ({
      angle: (i / count) * Math.PI * 2 + Math.random() * 0.3,
      distance: 140 + Math.random() * 120,
      delay: Math.random() * 120,
    }));
    setBurst((previous) => ({ id: (previous?.id ?? 0) + 1, pieces }));
    playSfx(big ? 'tada' : 'sparkle');
    await pause(big ? 1400 : 800);
    // On the daily path, this may finish the step and go back to the path.
    celebrated(big);
  };

  const overlay = burst ? (
    <View key={`celebration-${burst.id}`} pointerEvents="none" style={styles.overlay}>
      {burst.pieces.map((piece, i) => (
        <Particle key={i} index={i} {...piece} />
      ))}
    </View>
  ) : null;

  return { celebrate, overlay };
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  particle: { position: 'absolute' },
  strip: { width: 12, height: 20, borderRadius: 3 },
  dot: { width: 14, height: 14, borderRadius: 7 },
});
