import { BlendMode, Canvas, FilterMode, MipmapMode, PaintStyle, Picture, Skia, StrokeCap, StrokeJoin, type SkCanvas, type SkImage, type SkPaint } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { Image as RNImage } from 'react-native';

import { Pic } from '@/components/pic';
import { mix } from '@/constants/theme';
import { SPY_SPRITES, SPY_TARGET_SPRITES, type SpySprite } from '@/content/spy-sprites';
import type { Ground, Scene, Thing } from '@/lib/spy-scene';

/**
 * Draws an I spy scene (see `src/lib/spy-scene.ts`) with Skia: painted ground, then every person,
 * animal and thing as a hand-drawn storybook picture (built by scripts/build-spy-sprites.mjs), with
 * light paper grain over the whole page.
 *
 * The whole picture is recorded once into a Skia picture and then shown as a single image, so a
 * crowd of a few hundred things costs no more to show than one photo, even on a Fire tablet.
 */

const INK = '#4A3426'; // the same warm brown ink as the storybook pictures
const PAPER = '#F7F1E3';

// Paints are reused: a scene asks for the same few colours hundreds of times.
const paints = new Map<string, SkPaint>();
function fill(color: string): SkPaint {
  let p = paints.get(color);
  if (!p) {
    p = Skia.Paint();
    p.setAntiAlias(true);
    p.setColor(Skia.Color(color));
    paints.set(color, p);
  }
  return p;
}
function stroke(color: string, width: number): SkPaint {
  const key = `${color}/${width.toFixed(1)}`;
  let p = paints.get(key);
  if (!p) {
    p = Skia.Paint();
    p.setAntiAlias(true);
    p.setColor(Skia.Color(color));
    p.setStyle(PaintStyle.Stroke);
    p.setStrokeWidth(width);
    p.setStrokeCap(StrokeCap.Round);
    p.setStrokeJoin(StrokeJoin.Round);
    paints.set(key, p);
  }
  return p;
}

// Skia's functions are native and must be called on `Skia` itself, so this wraps rather than copies.
const rect = (x: number, y: number, w: number, h: number) => Skia.XYWHRect(x, y, w, h);

/** A small set of drawing helpers that fill a shape and then outline it. */
function pen(c: SkCanvas, ow: number) {
  return {
    circle(x: number, y: number, r: number, color: string, outline = true) {
      c.drawCircle(x, y, r, fill(color));
      if (outline) c.drawCircle(x, y, r, stroke(INK, ow));
    },
    oval(x: number, y: number, rx: number, ry: number, color: string, outline = true) {
      const r = rect(x - rx, y - ry, rx * 2, ry * 2);
      c.drawOval(r, fill(color));
      if (outline) c.drawOval(r, stroke(INK, ow));
    },
    box(x: number, y: number, w: number, h: number, radius: number, color: string, outline = true) {
      const r = Skia.RRectXY(rect(x, y, w, h), radius, radius);
      c.drawRRect(r, fill(color));
      if (outline) c.drawRRect(r, stroke(INK, ow));
    },
    shape(points: [number, number][], color: string, outline = true) {
      const b = Skia.PathBuilder.Make();
      points.forEach(([x, y], i) => (i ? b.lineTo(x, y) : b.moveTo(x, y)));
      const path = b.close().build();
      c.drawPath(path, fill(color));
      if (outline) c.drawPath(path, stroke(INK, ow));
    },
    /** A thick line with an outline: an arm, a leg, a stalk. */
    limb(x0: number, y0: number, x1: number, y1: number, width: number, color: string) {
      c.drawLine(x0, y0, x1, y1, stroke(INK, width + ow * 2));
      c.drawLine(x0, y0, x1, y1, stroke(color, width));
    },
    line(x0: number, y0: number, x1: number, y1: number, width: number, color = INK) {
      c.drawLine(x0, y0, x1, y1, stroke(color, width));
    },
  };
}
type Pen = ReturnType<typeof pen>;

function drawGround(c: SkCanvas, p: Pen, g: Ground, scene: Scene, ow: number) {
  const { width: w } = scene;
  switch (g.kind) {
    case 'specks':
      for (const [x, y] of g.points) c.drawCircle(x, y, g.r, fill(g.color));
      return;
    case 'path': {
      const [p0, p1, p2, p3] = g.points;
      const path = Skia.PathBuilder.Make().moveTo(p0[0], p0[1]).cubicTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]).build();
      c.drawPath(path, stroke('#C9A66B', g.width + ow * 2));
      c.drawPath(path, stroke('#EBD5A7', g.width));
      return;
    }
    case 'pond':
    case 'fountain': {
      if (g.kind === 'fountain') p.oval(g.cx, g.cy, g.rx, g.ry, '#B0A99F');
      const inner = g.kind === 'fountain' ? 0.82 : 1;
      p.oval(g.cx, g.cy, g.rx * inner, g.ry * inner, '#4FB3E8');
      p.oval(g.cx - g.rx * 0.1, g.cy - g.ry * 0.1, g.rx * 0.7 * inner, g.ry * 0.6 * inner, '#79CBF0', false);
      for (let i = 0; i < 4; i++) {
        const x = g.cx + (i - 1.5) * g.rx * 0.35;
        const y = g.cy + ((i % 2) - 0.5) * g.ry * 0.5;
        c.drawPath(Skia.PathBuilder.Make().addArc(rect(x - g.rx * 0.12, y - g.ry * 0.08, g.rx * 0.24, g.ry * 0.16), 200, 140).build(), stroke('#FFFFFF', Math.max(1.4, ow * 0.8)));
      }
      if (g.kind === 'fountain') {
        p.box(g.cx - g.rx * 0.08, g.cy - g.ry * 0.9, g.rx * 0.16, g.ry * 0.9, g.rx * 0.04, '#B0A99F');
        p.oval(g.cx, g.cy - g.ry * 0.95, g.rx * 0.28, g.ry * 0.14, '#79CBF0');
      }
      return;
    }
    case 'bed': {
      p.oval(g.cx, g.cy, g.rx, g.ry, '#8D5B3C');
      for (let i = 0; i < 9; i++) {
        const ang = i * 2.4;
        c.drawCircle(g.cx + Math.cos(ang) * g.rx * 0.65 * ((i % 3) / 3 + 0.4), g.cy + Math.sin(ang) * g.ry * 0.55, g.ry * 0.22, fill(g.colors[i % 2]));
      }
      return;
    }
    case 'road': {
      c.drawRect(rect(-10, g.y, w + 20, g.height), fill('#5C677D'));
      c.drawRect(rect(-10, g.y - ow, w + 20, ow * 2.5), fill('#ADB5BD'));
      c.drawRect(rect(-10, g.y + g.height - ow, w + 20, ow * 2.5), fill('#ADB5BD'));
      for (let x = 0; x < w; x += g.height * 1.1) c.drawRect(rect(x, g.y + g.height / 2 - ow * 0.7, g.height * 0.55, ow * 1.4), fill('#FFFFFF'));
      return;
    }
    case 'sea': {
      c.drawRect(rect(0, 0, w, g.height), fill('#3FA7D6'));
      c.drawRect(rect(0, g.height * 0.55, w, g.height * 0.45), fill('#59C3E8'));
      const wave = stroke('#FFFFFF', Math.max(1.6, ow));
      for (let y = g.height * 0.15; y < g.height; y += g.height * 0.22)
        for (let x = ((y / 7) % 40) - 40; x < w; x += 46)
          c.drawPath(Skia.PathBuilder.Make().addArc(rect(x, y, 22, 10), 200, 140).build(), wave);
      c.drawRect(rect(0, g.height - ow * 1.5, w, ow * 3), fill('#FFFFFF'));
      return;
    }
    case 'ice': {
      p.oval(g.cx, g.cy, g.rx, g.ry, '#CDEBF7');
      p.oval(g.cx - g.rx * 0.15, g.cy - g.ry * 0.15, g.rx * 0.6, g.ry * 0.5, '#E3F4FB', false);
      for (const [dx, dy, len] of [[-0.4, -0.2, 0.25], [0.1, 0.3, 0.3], [0.35, -0.3, 0.2]])
        c.drawLine(g.cx + dx * g.rx, g.cy + dy * g.ry, g.cx + (dx + len) * g.rx, g.cy + (dy - len * 0.3) * g.ry, stroke('#FFFFFF', Math.max(1.4, ow)));
      return;
    }
    case 'patch': {
      p.box(g.x, g.y, g.w, g.h, ow * 4, g.colors[0]);
      if (g.rows) {
        // Rows of little plants across the field.
        const gapY = g.h / 5;
        for (let y = g.y + gapY * 0.7; y < g.y + g.h - gapY * 0.3; y += gapY)
          for (let x = g.x + gapY * 0.6; x < g.x + g.w - gapY * 0.3; x += gapY * 0.9) c.drawCircle(x, y, gapY * 0.28, fill(g.colors[1]));
      } else {
        c.drawRRect(Skia.RRectXY(rect(g.x, g.y, g.w, g.h), ow * 4, ow * 4), stroke(g.colors[1], ow * 3));
      }
      return;
    }
    case 'seabed': {
      const top = scene.height - g.height;
      const b = Skia.PathBuilder.Make().moveTo(-10, top);
      for (let x = 0; x <= w + 40; x += 40) b.quadTo(x - 20, top - g.height * 0.15, x, top);
      const bed = b.lineTo(w + 10, scene.height + 10).lineTo(-10, scene.height + 10).close().build();
      c.drawPath(bed, fill('#F2D49B'));
      for (let x = 13; x < w; x += 37) c.drawCircle(x, top + ((x * 7) % (g.height * 0.8)) + g.height * 0.15, 2, fill('#D9B676'));
      return;
    }
    case 'towel': {
      c.save();
      c.rotate(-8 + (g.x % 16), g.x, g.y);
      p.box(g.x - g.w / 2, g.y - g.h / 2, g.w, g.h, 4, g.colors[0]);
      for (let i = 1; i < 4; i += 2) c.drawRect(rect(g.x - g.w / 2 + 1, g.y - g.h / 2 + (i * g.h) / 4, g.w - 2, g.h / 8), fill(g.colors[1]));
      c.restore();
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// The pictures, loaded once and kept
// ---------------------------------------------------------------------------

const images = new Map<number, SkImage>();
const loading = new Map<number, Promise<void>>();

function load(file: number) {
  if (images.has(file)) return Promise.resolve();
  let job = loading.get(file);
  if (!job) {
    job = (async () => {
      const uri = RNImage.resolveAssetSource(file)?.uri;
      if (!uri) return;
      const data = await Skia.Data.fromURI(uri);
      const image = Skia.Image.MakeImageFromEncoded(data);
      if (image) images.set(file, image);
    })();
    loading.set(file, job);
  }
  return job;
}

/** True once every picture this scene needs has loaded. */
function useScenePictures(scene: Scene) {
  const files = useMemo(() => {
    const kinds = new Set(scene.things.map((t) => t.kind).filter((k) => k !== 'target'));
    const list = [...kinds].flatMap((k) => (SPY_SPRITES[k] ?? []).map((s) => s.file));
    const target = SPY_TARGET_SPRITES[scene.target.name];
    return target ? [...list, target.file] : list;
  }, [scene]);
  // Bumped when pictures finish loading, so the scene draws again with them.
  const [, setLoaded] = useState(0);
  useEffect(() => {
    let live = true;
    if (!files.every((f) => images.has(f))) Promise.all(files.map(load)).then(() => live && setLoaded((n) => n + 1));
    return () => {
      live = false;
    };
  }, [files]);
  return files.every((f) => images.has(f));
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

/** Which of a kind's pictures a thing uses: always the same one for the same spot. */
function spriteFor(t: Thing): SpySprite | undefined {
  const list = SPY_SPRITES[t.kind];
  if (!list?.length) return undefined;
  return list[Math.abs(Math.floor(t.x * 31 + t.y * 17 + t.pose * 7)) % list.length];
}

/** Draws a picture `height` tall, standing with the middle of its bottom edge on (x, y). */
function drawSprite(c: SkCanvas, sprite: SpySprite, x: number, y: number, height: number, flip: boolean) {
  const image = images.get(sprite.file);
  if (!image) return;
  const width = height * sprite.aspect;
  const src = rect(0, 0, image.width(), image.height());
  c.save();
  if (flip) {
    c.translate(x, 0);
    c.scale(-1, 1);
    c.translate(-x, 0);
  }
  c.drawImageRectOptions(image, src, rect(x - width / 2, y - height, width, height), FilterMode.Linear, MipmapMode.None, null);
  c.restore();
}

function drawThing(c: SkCanvas, t: Thing) {
  const sprite = spriteFor(t);
  if (!sprite) return;
  // A butterfly flies a little above the spot it is placed at.
  const y = t.kind === 'butterfly' ? t.y - t.s * 0.5 : t.y;
  drawSprite(c, sprite, t.x, y, t.s, t.flip);
}

/** The target, fitted into a square of `size` centred on (x, y). */
function drawTarget(c: SkCanvas, name: string, x: number, y: number, size: number) {
  const sprite = SPY_TARGET_SPRITES[name];
  if (!sprite) return;
  const height = sprite.aspect > 1 ? size / sprite.aspect : size;
  drawSprite(c, sprite, x, y + height / 2, height, false);
}

/** Records the whole scene into one Skia picture. */
function record(scene: Scene) {
  const recorder = Skia.PictureRecorder();
  const c = recorder.beginRecording(rect(0, 0, scene.width, scene.height));
  const ow = Math.max(1.4, scene.target.size * 0.04);
  const p = pen(c, ow);
  // The ground is a softer, paper-toned version of each place's colour.
  c.drawRect(rect(0, 0, scene.width, scene.height), fill(mix(scene.background, PAPER, 0.3)));
  if (scene.kind === 'town') {
    // paving stones
    const step = scene.target.size * 0.9;
    const joint = stroke('#D6C7B2', 1.2);
    for (let x = 0; x < scene.width; x += step) c.drawLine(x, 0, x, scene.height, joint);
    for (let y = 0; y < scene.height; y += step) c.drawLine(0, y, scene.width, y, joint);
  }
  if (scene.kind === 'ocean') {
    // Soft light coming down through the water.
    for (let i = 0; i < 4; i++) {
      const x = ((i + 0.5) * scene.width) / 4;
      const ray = Skia.PathBuilder.Make().moveTo(x - 20, 0).lineTo(x + 30, 0).lineTo(x + 90, scene.height).lineTo(x + 10, scene.height).close().build();
      c.drawPath(ray, fill('rgba(255,255,255,0.08)'));
    }
  }
  for (const g of scene.ground) drawGround(c, p, g, scene, ow);
  for (const t of scene.things) {
    if (t.kind === 'target') drawTarget(c, scene.target.name, scene.target.x, scene.target.y, scene.target.size);
    else drawThing(c, t);
  }
  // Light paper grain over the whole page, like the storybook pictures.
  const grain = Skia.Paint();
  grain.setShader(Skia.Shader.MakeFractalNoise(0.05, 0.05, 4, 7, 0, 0));
  grain.setAlphaf(0.1);
  grain.setBlendMode(BlendMode.Multiply);
  c.drawRect(rect(0, 0, scene.width, scene.height), grain);
  return recorder.finishRecordingAsPicture();
}

export function SpySceneCanvas({ scene }: { scene: Scene }) {
  const ready = useScenePictures(scene);
  const picture = useMemo(() => (ready ? record(scene) : null), [scene, ready]);
  return <Canvas style={{ width: scene.width, height: scene.height }}>{picture ? <Picture picture={picture} /> : null}</Canvas>;
}

/** The thing to look for, as the same picture as in the scene, for the question at the top. */
export function SpyTargetIcon({ name, size }: { name: string; size: number }) {
  return <Pic name={name} size={size} />;
}
