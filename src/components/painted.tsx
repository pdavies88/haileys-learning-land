import { Canvas, FractalNoise, Group, Path, RadialGradient, Skia, vec, type SkPath } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { mix, shade } from '@/constants/theme';

/** The storybook art's ink: warm dark brown, never black. */
export const INK = '#4A3426';

const PAPER = '#F7F1E3';

/**
 * Redraws a path with a gentle, smooth wobble, the way a hand never draws a perfectly straight line.
 * Points are taken along each outline and nudged in and out along it by two slow waves. Fill and
 * outline both use the result, so they always line up.
 */
export function wobble(path: SkPath, amount: number, seed: number) {
  const builder = Skia.PathBuilder.Make();
  const contours = Skia.ContourMeasureIter(path, true, 1);
  for (let contour = contours.next(); contour; contour = contours.next()) {
    const length = contour.length();
    const steps = Math.max(24, Math.round(length / 4));
    for (let i = 0; i <= steps; i++) {
      const [p, t] = contour.getPosTan((i / steps) * length);
      const a = (i / steps) * Math.PI * 2;
      const n = Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 7 + seed * 1.7) * 0.4;
      const x = p.x - t.y * n * amount;
      const y = p.y + t.x * n * amount;
      if (i === 0) builder.moveTo(x, y);
      else builder.lineTo(x, y);
    }
    builder.close();
  }
  return builder.build();
}

type Props = {
  /** The outline to paint, drawn in a box `width` by `height` from (0, 0). */
  path: SkPath;
  width: number;
  height: number;
  color: string;
  /** Changes the wobble of the outline and the paper grain, so neighbours don't look stamped. */
  seed?: number;
  /** Ink width; scales with size by default. */
  ink?: number;
};

/**
 * Paints a shape the way the storybook pictures are drawn: a watercolour fill that is lighter where
 * the light falls, paper grain over it, and a warm brown ink outline that wobbles a little like a
 * hand-drawn line. One look for every shape, board and pad drawn in code, in any colour.
 */
export function Painted({ path, width, height, color, seed = 1, ink }: Props) {
  const line = Math.min(4.5, ink ?? Math.max(1.8, Math.min(width, height) * 0.028));
  const radius = Math.max(width, height) * 0.75;
  const drawn = useMemo(() => wobble(path, Math.max(0.8, Math.min(width, height) * 0.012), seed), [path, width, height, seed]);
  // Bright colours step a little toward the paper, like watercolour on cream.
  const base = mix(color, PAPER, 0.12);
  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Group>
        <Path path={drawn}>
          <RadialGradient c={vec(width * 0.38, height * 0.32)} r={radius} colors={[shade(base, 0.28), base, shade(base, -0.12)]} positions={[0, 0.55, 1]} />
        </Path>
        <Path path={drawn} opacity={0.18} blendMode="multiply">
          <FractalNoise freqX={0.05} freqY={0.05} octaves={4} seed={seed} />
        </Path>
        <Path path={drawn} style="stroke" strokeWidth={line} strokeJoin="round" strokeCap="round" color={INK} />
      </Group>
    </Canvas>
  );
}

/** A rounded rectangle path inset so a painted outline isn't clipped at the edge. */
export function roundedBox(width: number, height: number, radius: number, inset = 3) {
  return Skia.PathBuilder.Make()
    .addRRect(Skia.RRectXY(Skia.XYWHRect(inset, inset, width - inset * 2, height - inset * 2), radius, radius))
    .build();
}

/** A painted rounded rectangle, for boards, pads and card backs. */
export function PaintedBox({ width, height, radius, color, seed }: { width: number; height: number; radius: number; color: string; seed?: number }) {
  const path = useMemo(() => roundedBox(width, height, radius), [width, height, radius]);
  return <Painted path={path} width={width} height={height} color={color} seed={seed} />;
}
