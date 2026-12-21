import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useCelebration } from '@/components/celebration';
import { GameScreen } from '@/components/game-screen';
import { PaintedBox } from '@/components/painted';
import { Pic } from '@/components/pic';
import { say } from '@/content/learning';
import { pause, speak } from '@/lib/audio';

const CANDLES = 4;
const SMELL_MS = 3500; // a slow breath in
const BLOW_MS = 4500; // a longer breath out
const CANDLE_COLORS = ['#E8A0B4', '#9CC3E6', '#F2D27A', '#A8D5A2'];

type Phase = 'ready' | 'smell' | 'blow' | 'party';

/** One candle on the cake. Its flame flickers while lit, shrinks as she blows, and leaves a puff of smoke. */
function Candle({ color, lit, blowing, size, seed }: { color: string; lit: boolean; blowing: boolean; size: number; seed: number }) {
  const flame = useSharedValue(lit ? 1 : 0);
  const flicker = useSharedValue(0);
  const smoke = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || !lit) {
      cancelAnimation(flicker);
      flicker.set(0);
      return;
    }
    flicker.set(withRepeat(withSequence(withTiming(1, { duration: 180 }), withTiming(-1, { duration: 220 })), -1, true));
  }, [lit, reduceMotion, flicker]);

  useEffect(() => {
    if (blowing) {
      // The flame bends and shrinks through the whole breath out, then goes out.
      flame.set(withTiming(0, { duration: BLOW_MS, easing: Easing.in(Easing.quad) }));
      smoke.set(0);
      smoke.set(withSequence(withTiming(0, { duration: BLOW_MS - 300 }), withTiming(1, { duration: 1600 })));
    } else if (lit) {
      flame.set(withTiming(1, { duration: 400 }));
      smoke.set(0);
    }
  }, [blowing, lit, flame, smoke]);

  const flameStyle = useAnimatedStyle(() => ({
    opacity: flame.value > 0.03 ? 1 : 0,
    transform: [{ rotate: `${flicker.value * 4 + (1 - flame.value) * 25}deg` }, { scale: 0.35 + flame.value * 0.65 }],
  }));
  const smokeStyle = useAnimatedStyle(() => ({
    opacity: smoke.value > 0 ? 0.6 * (1 - smoke.value) : 0,
    transform: [{ translateY: -smoke.value * size * 0.9 }, { scale: 0.6 + smoke.value * 0.8 }],
  }));

  const w = size * 0.26;
  const h = size;
  return (
    <View style={{ width: size * 0.5, height: h + size * 0.55, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View style={[styles.smoke, { width: size * 0.3, height: size * 0.3, borderRadius: size, top: 0 }, smokeStyle]} />
      <Animated.View style={[{ width: size * 0.3, height: size * 0.45, transformOrigin: 'bottom' }, flameStyle]}>
        <View style={[styles.glow, { borderRadius: size }]} />
        <View style={[styles.flame, { borderTopLeftRadius: size * 0.15, borderTopRightRadius: size * 0.15, borderBottomLeftRadius: size * 0.2, borderBottomRightRadius: size * 0.2 }]}>
          <View style={styles.flameCore} />
        </View>
      </Animated.View>
      <View style={{ width: 2, height: size * 0.08, backgroundColor: '#4A3426' }} />
      <PaintedBox width={w} height={h} radius={w * 0.3} color={color} seed={seed} />
    </View>
  );
}

/**
 * Breathe with me: blow out the birthday candles. She taps the flower and smells it while it grows,
 * then blows while a candle flickers out. The narrator sets the slow pace, so there is no counting,
 * nothing to hold and no way to get it wrong. Four candles, then a little party.
 */
export default function Breathe() {
  const { width, height } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>('ready');
  const [out, setOut] = useState(0);
  const run = useRef(0);
  const bloom = useSharedValue(0);
  const nudge = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  const { celebrate, overlay } = useCelebration();
  const cake = Math.min(width * 0.8, height * 0.32, 340);
  const candle = cake * 0.24;
  const flower = Math.min(width * 0.36, 150);

  useEffect(() => {
    speak(say.line('brIntro'));
    const r = run;
    return () => {
      r.current += 1;
    };
  }, []);

  // The flower bobs gently while it waits to be tapped.
  useEffect(() => {
    if (phase !== 'ready' || reduceMotion) {
      cancelAnimation(nudge);
      nudge.set(0);
      return;
    }
    nudge.set(withRepeat(withSequence(withTiming(-8, { duration: 700 }), withTiming(0, { duration: 700 })), -1));
  }, [phase, reduceMotion, nudge]);

  const breathe = async () => {
    if (phase !== 'ready') return;
    const id = ++run.current;
    setPhase('smell');
    speak(say.line('brSmell'));
    bloom.set(withTiming(1, { duration: SMELL_MS, easing: Easing.inOut(Easing.sin) }));
    await pause(SMELL_MS + 300);
    if (run.current !== id) return;
    setPhase('blow');
    speak(say.line('brBlow'));
    bloom.set(withTiming(0, { duration: BLOW_MS, easing: Easing.inOut(Easing.sin) }));
    await pause(BLOW_MS + 500);
    if (run.current !== id) return;
    const done = out + 1;
    setOut(done);
    if (done < CANDLES) {
      setPhase('ready');
      return;
    }
    setPhase('party');
    await celebrate(true);
    await speak(say.line('brDone'));
    if (run.current !== id) return;
    await pause(800);
    if (run.current !== id) return;
    setOut(0);
    setPhase('ready');
  };

  const flowerStyle = useAnimatedStyle(() => ({ transform: [{ translateY: nudge.value }, { scale: 1 + bloom.value * 0.3 }] }));
  const scentStyle = useAnimatedStyle(() => ({ opacity: bloom.value * 0.8, transform: [{ scale: 0.8 + bloom.value * 0.7 }] }));

  return (
    <GameScreen title="Breathe with me" background="#F3EAF2" onRepeat={() => speak(say.line('brIntro'))}>
      <View style={styles.body}>
        <View style={{ width: cake, alignItems: 'center' }}>
          <View style={[styles.candles, { width: cake * 0.62, marginBottom: -cake * 0.36 }]}>
            {Array.from({ length: CANDLES }, (_, i) => (
              <Candle key={i} color={CANDLE_COLORS[i]} lit={i >= out} blowing={phase === 'blow' && i === out} size={candle} seed={i + 5} />
            ))}
          </View>
          <Pic name="cake-plain" size={cake} />
        </View>

        <Pressable
          onPress={breathe}
          disabled={phase !== 'ready'}
          accessibilityRole="button"
          accessibilityLabel="Smell the flower, then blow out a candle"
          style={{ width: flower * 1.6, height: flower * 1.6, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[styles.scent, { width: flower * 1.4, height: flower * 1.4, borderRadius: flower }, scentStyle]} />
          <Animated.View style={flowerStyle}>
            <Pic name="flower" size={flower} />
          </Animated.View>
        </Pressable>
      </View>
      {phase === 'party' ? <Animated.View entering={FadeIn} pointerEvents="none" style={StyleSheet.absoluteFill} /> : null}
      {overlay}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly', padding: 16 },
  candles: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', zIndex: 1 },
  flame: { flex: 1, backgroundColor: '#F6B23C', borderWidth: 2, borderColor: '#B5651D', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: '18%' },
  flameCore: { width: '45%', height: '45%', borderRadius: 99, backgroundColor: '#FFF1B8' },
  glow: { position: 'absolute', left: '-60%', right: '-60%', top: '-30%', bottom: '-30%', backgroundColor: 'rgba(255, 214, 120, 0.35)' },
  smoke: { position: 'absolute', backgroundColor: '#B8AFAA' },
  scent: { position: 'absolute', backgroundColor: 'rgba(255, 190, 215, 0.45)' },
});

export { GameError as ErrorBoundary } from '@/components/game-error';
