import { Canvas, DashPathEffect, Path, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { INK, Painted } from '@/components/painted';
import type { BuildShape } from '@/content/learning';

// Each shape as an SVG path on a 100 x 100 box.
const SHAPE_PATHS: Record<BuildShape, string> = {
  circle: 'M50 6a44 44 0 1 1 0 88a44 44 0 1 1 0-88z',
  square: 'M12 12h76v76h-76z',
  rectangle: 'M4 4h92v92h-92z',
  triangle: 'M50 8l44 80h-88z',
  star: 'M50 5l13 28l31 4l-23 21l6 31l-27-15l-27 15l6-31l-23-21l31-4z',
  heart: 'M50 88c-30-20-44-36-44-54c0-14 10-24 22-24c10 0 17 6 22 14c5-8 12-14 22-14c12 0 22 10 22 24c0 18-14 34-44 54z',
  diamond: 'M50 4l40 46l-40 46l-40-46z',
};
const SEEDS: Record<BuildShape, number> = { circle: 3, square: 5, rectangle: 7, triangle: 11, star: 13, heart: 17, diamond: 19 };

type Props = { shape: BuildShape; color: string; size: number; hole?: boolean; width?: number; height?: number };

/**
 * A shape painted in the storybook style (see Painted), or its dashed "home" outline when `hole`
 * is set. Pass width and height to stretch it.
 */
export function Shape({ shape, color, size, hole, width = size, height = size }: Props) {
  const path = useMemo(() => {
    // A small inset keeps the ink outline inside the canvas.
    const inset = Math.max(3, Math.min(width, height) * 0.04);
    const m = Skia.Matrix();
    m.translate(inset, inset);
    m.scale((width - inset * 2) / 100, (height - inset * 2) / 100);
    return Skia.PathBuilder.MakeFromPath(Skia.Path.MakeFromSVGString(SHAPE_PATHS[shape])!).transform(m).build();
  }, [shape, width, height]);

  if (hole) {
    return (
      <Canvas style={{ width, height }}>
        <Path path={path} color="rgba(74,52,38,0.10)" />
        <Path path={path} color="rgba(74,52,38,0.45)" style="stroke" strokeWidth={3}>
          <DashPathEffect intervals={[8, 6]} />
        </Path>
      </Canvas>
    );
  }
  return <Painted path={path} width={width} height={height} color={color} seed={SEEDS[shape]} ink={Math.max(1.8, Math.min(width, height) * 0.032)} />;
}

export { INK };
