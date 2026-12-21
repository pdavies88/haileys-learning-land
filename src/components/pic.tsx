import { Image, type ImageStyle } from 'expo-image';
import type { StyleProp } from 'react-native';

import { PICTURE_FILES } from '@/content/picture-files';
import { STORYBOOK_FILES } from '@/content/storybook-files';

/** One of the app's storybook pictures, by name. Pictures with no emoji live in STORYBOOK_FILES. */
export function Pic({ name, size, style }: { name: string; size: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={PICTURE_FILES[name] ?? STORYBOOK_FILES[name]}
      style={[{ width: size, height: size }, style]}
      contentFit="contain"
      accessibilityIgnoresInvertColors
    />
  );
}
