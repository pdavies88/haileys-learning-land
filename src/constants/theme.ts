import { Platform } from 'react-native';

/**
 * A storybook palette taken from the logo: warm paper, soft brown ink, and earthy, slightly muted
 * colours (moss, ochre, rust, dusk blue) like a hand-painted picture book. Bright colours stay in
 * the games, where they help children find things. The app always uses this light look.
 */
export const Colors = {
  text: '#3B2F26',
  textSoft: '#7A6A5C',
  background: '#F7F1E3',
  ink: '#3B2F26',
  brand: '#4F7CA8',
  brandSoft: '#EAE1CC',
  card: '#FFFDF7',
  line: 'rgba(59, 47, 38, 0.10)',
  /** The warm paper edge under raised cards and buttons. */
  edge: '#E3D5BC',
  // Accents, softened to match the storybook art. They keep their old names, so every game picks
  // up the new palette at once.
  purple: '#8A6A9E',
  purpleDark: '#5A3F6E',
  pink: '#C8607A',
  yellow: '#E8B84A',
  green: '#4E9A5E',
  blue: '#4F7CA8',
  orange: '#D0842E',
  teal: '#3F8682',
  sky: '#E4EDF0',
  shadow: 'rgba(59, 47, 38, 0.16)',
  white: '#FFFFFF',
};

export const Fonts = {
  regular: 'Fredoka_500Medium',
  bold: 'Fredoka_600SemiBold',
  heavy: 'Fredoka_700Bold',
};

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const Radius = { sm: 14, md: 22, lg: 28, xl: 36 };

/** Smallest comfortable tap target for little fingers. */
export const MIN_TAP = 64;

/** A soft, layered shadow that lifts cards off the page. */
export const cardShadow = Platform.select({
  default: { boxShadow: `0 2px 4px rgba(59, 47, 38, 0.06), 0 10px 24px ${Colors.shadow}` },
});

/**
 * A chunky "3D" edge under a button, like a toy key. `edge` is a darker shade of the button color.
 * The button sinks into the edge when pressed (see Bouncy).
 */
export function raised(edge: string, depth = 6) {
  return { boxShadow: `0 ${depth}px 0 ${edge}, 0 ${depth + 8}px 20px rgba(59, 47, 38, 0.16)` };
}

/** A diagonal gradient between two colors. Falls back to the first color where gradients aren't drawn. */
export function gradient(from: string, to: string, angle = 160) {
  return { backgroundColor: from, experimental_backgroundImage: `linear-gradient(${angle}deg, ${from}, ${to})` };
}

/** Darkens (negative) or lightens (positive) a #RRGGBB color by `amount` (-1 to 1). */
export function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Blends a #RRGGBB colour toward another by `amount` (0 keeps `hex`, 1 gives `toward`). */
export function mix(hex: string, toward: string, amount: number) {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(toward.slice(1), 16);
  const ch = (shift: number) => Math.round(((a >> shift) & 255) * (1 - amount) + ((b >> shift) & 255) * amount);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}
