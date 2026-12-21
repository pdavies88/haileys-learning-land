/* eslint-disable react-hooks/refs -- the flagged code runs in finger handlers, not during render. */
import * as Haptics from 'expo-haptics';
import { Canvas, FractalNoise, Group, Path, RadialGradient, Skia, vec, type SkPath } from '@shopify/react-native-skia';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';

import { GameScreen } from '@/components/game-screen';
import { INK, roundedBox, wobble } from '@/components/painted';
import { Spacing, mix, shade } from '@/constants/theme';
import { say } from '@/content/learning';
import { pause, playSfx, speak } from '@/lib/audio';

const SHEETS = ['#9CC3E6', '#E8A0B4', '#A8D5A2', '#F2D27A', '#C3B1E1'];
const SIZE = 84; // roughly how big each bubble is

type Bubble = { x: number; y: number; r: number; shape: SkPath; flat: SkPath; shine: SkPath; crease: SkPath };

/** Every bubble's painted outline, worked out once per sheet size. */
function useBubbles(cols: number, rows: number, cellW: number, cellH: number, size: number) {
  return useMemo(() => {
    const list: Bubble[] = [];
    for (let i = 0; i < cols * rows; i++) {
      const x = (i % cols) * cellW + cellW / 2;
      const y = Math.floor(i / cols) * cellH + cellH / 2;
      const r = size / 2;
      const circle = (radius: number) => Skia.PathBuilder.Make().addCircle(x, y, radius).build();
      const shine = Skia.PathBuilder.Make()
        .addArc(Skia.XYWHRect(x - r * 0.62, y - r * 0.62, r * 1.24, r * 1.24), 195, 55)
        .build();
      const crease = Skia.PathBuilder.Make()
        .moveTo(x - r * 0.4, y - r * 0.1)
        .lineTo(x - r * 0.05, y + r * 0.15)
        .lineTo(x + r * 0.35, y - r * 0.15)
        .build();
      list.push({ x, y, r, shape: wobble(circle(r * 0.92), Math.max(0.6, r * 0.014), i + 1), flat: wobble(circle(r * 0.8), r * 0.09, i + 7), shine, crease });
    }
    return list;
  }, [cols, rows, cellW, cellH, size]);
}

/** The whole sheet in one drawing: painted bubbles, lit from the top left, and flat crinkled ones once popped. */
function Sheet({ width, height, color, bubbles, popped }: { width: number; height: number; color: string; bubbles: Bubble[]; popped: Set<number> }) {
  const paper = useMemo(() => roundedBox(width, height, 28, 0), [width, height]);
  const light = shade(color, 0.35);
  const dark = shade(color, -0.12);
  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Path path={paper} color={mix(color, '#F7F1E3', 0.55)} />
      <Path path={paper} opacity={0.12} blendMode="multiply">
        <FractalNoise freqX={0.04} freqY={0.04} octaves={4} seed={3} />
      </Path>
      {bubbles.map((b, i) =>
        popped.has(i) ? (
          <Group key={i}>
            <Path path={b.flat} color={mix(color, '#F7F1E3', 0.7)} />
            <Path path={b.flat} color="rgba(74, 52, 38, 0.45)" style="stroke" strokeWidth={1.5} />
            <Path path={b.crease} color="rgba(74, 52, 38, 0.3)" style="stroke" strokeWidth={1.5} strokeCap="round" strokeJoin="round" />
          </Group>
        ) : (
          <Group key={i}>
            <Path path={b.shape}>
              <RadialGradient c={vec(b.x - b.r * 0.35, b.y - b.r * 0.4)} r={b.r * 1.5} colors={[light, color, dark]} positions={[0, 0.5, 1]} />
            </Path>
            <Path path={b.shape} color={INK} style="stroke" strokeWidth={Math.max(1.6, b.r * 0.06)} strokeJoin="round" />
            <Path path={b.shine} color="rgba(255, 252, 244, 0.9)" style="stroke" strokeWidth={b.r * 0.13} strokeCap="round" />
          </Group>
        ),
      )}
    </Canvas>
  );
}

/**
 * Bubble wrap: swipe a finger across the sheet to pop every bubble it passes over, with a pop and a
 * little buzz each time. A tap pops one bubble, and several fingers work at once. Nothing to win
 * or lose, just squishing; a full sheet is followed by a fresh one in a new colour. A calm-down
 * game, so fast popping is welcome here.
 */
export default function Pop() {
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [sheet, setSheet] = useState(0);
  const [popped, setPopped] = useState<Set<number>>(new Set());
  // The finger handlers read these between renders, so a fast swipe never pops a bubble twice.
  const live = useRef({ popped: new Set<number>(), sheet: 0, last: new Map<number, [number, number]>() });

  useEffect(() => {
    speak(say.line('popIntro'));
  }, []);

  const cols = Math.max(4, Math.floor(area.width / SIZE));
  const rows = Math.max(4, Math.floor(area.height / SIZE));
  const total = cols * rows;
  const cellW = area.width / cols;
  const cellH = area.height / rows;
  const bubble = Math.min(cellW, cellH) * 0.86;
  const bubbles = useBubbles(cols, rows, cellW, cellH, bubble);

  const pop = (i: number) => {
    const s = live.current;
    if (s.popped.has(i)) return;
    s.popped.add(i);
    setPopped(new Set(s.popped));
    playSfx(i % 3 === 0 ? 'snap' : 'pop', { always: true });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    if (s.popped.size < total) return;
    const on = s.sheet;
    pause(600).then(() => {
      if (on !== s.sheet) return;
      speak(say.line('popMore'));
      s.popped = new Set();
      s.sheet += 1;
      setPopped(new Set());
      setSheet(s.sheet);
    });
  };

  /** Pops the bubble under (x, y), if the finger is over a bubble and not the gap between them. */
  const popAt = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= area.width || y >= area.height) return;
    const col = Math.floor(x / cellW);
    const row = Math.floor(y / cellH);
    const dx = x - (col + 0.5) * cellW;
    const dy = y - (row + 0.5) * cellH;
    // A little bigger than the bubble, so a finger brushing its edge still pops it.
    if (dx * dx + dy * dy <= (bubble * 0.6) ** 2) pop(row * cols + col);
  };

  /** Pops every bubble along a finger's path, so a quick swipe doesn't skip any. */
  const sweep = (from: [number, number], to: [number, number]) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (bubble / 4)));
    for (let k = 1; k <= steps; k++) popAt(from[0] + ((to[0] - from[0]) * k) / steps, from[1] + ((to[1] - from[1]) * k) / steps);
  };

  // A manual gesture follows every finger on the sheet, each on its own path.
  const fingers = Gesture.Manual()
    .runOnJS(true)
    .onTouchesDown((e) => {
      for (const t of e.changedTouches) {
        live.current.last.set(t.id, [t.x, t.y]);
        popAt(t.x, t.y);
      }
    })
    .onTouchesMove((e) => {
      for (const t of e.changedTouches) {
        const from = live.current.last.get(t.id) ?? [t.x, t.y];
        live.current.last.set(t.id, [t.x, t.y]);
        sweep(from, [t.x, t.y]);
      }
    })
    .onTouchesUp((e) => {
      for (const t of e.changedTouches) live.current.last.delete(t.id);
    })
    .onTouchesCancelled((e) => {
      for (const t of e.changedTouches) live.current.last.delete(t.id);
    });

  const color = SHEETS[sheet % SHEETS.length];
  return (
    <GameScreen title="Bubble wrap" background="#EAF6FF" calm={false} onRepeat={() => speak(say.line('popIntro'))}>
      <View style={styles.body}>
        <GestureDetector gesture={fingers}>
          {/* A steady view holds the gesture; the sheet inside is swapped for a fresh one each time. */}
          <View style={styles.sheet} onLayout={(e: LayoutChangeEvent) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
          <Animated.View key={sheet} entering={FadeIn.duration(400)} style={StyleSheet.absoluteFill}>
            {area.width > 0 && <Sheet width={area.width} height={area.height} color={color} bubbles={bubbles} popped={popped} />}
            {/* Screen readers get one button per bubble; fingers use the sheet's own gesture. */}
            {area.width > 0 &&
              bubbles.map((b, i) => (
                <View
                  key={i}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel="Bubble"
                  onAccessibilityTap={() => pop(i)}
                  pointerEvents="none"
                  style={{ position: 'absolute', left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2 }}
                />
              ))}
          </Animated.View>
          </View>
        </GestureDetector>
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, padding: Spacing.md },
  sheet: { flex: 1, borderRadius: 28, overflow: 'hidden' },
});

export { GameError as ErrorBoundary } from '@/components/game-error';
