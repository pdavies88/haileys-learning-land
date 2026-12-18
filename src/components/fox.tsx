import { Image } from 'expo-image';
import { useEffect } from 'react';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { PICTURE_FILES } from '@/content/picture-files';
import { STORYBOOK_FILES } from '@/content/storybook-files';

export type FoxPose = 'wave' | 'cheer' | 'point' | 'sleep';

/**
 * The fox who guides the daily path. Each pose comes from generated storybook art
 * (assets/storybook/fox-<pose>.png); until a pose is drawn, the fox picture stands in. The fox
 * bobs slowly while it waits, and hops when it cheers. Both stay still if the device asks for
 * less motion.
 */
export function Fox({ pose, size }: { pose: FoxPose; size: number }) {
  const source = STORYBOOK_FILES[`fox-${pose}`] ?? STORYBOOK_FILES['fox-wave'] ?? PICTURE_FILES.fox;
  const reduceMotion = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    const lift = pose === 'cheer' ? size * 0.14 : size * 0.04;
    const time = pose === 'cheer' ? 280 : 1400;
    y.set(withRepeat(withSequence(withTiming(-lift, { duration: time, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: time, easing: Easing.in(Easing.quad) })), pose === 'cheer' ? 3 : -1));
    return () => cancelAnimation(y);
  }, [pose, size, reduceMotion, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={style}>
      <Image source={source} style={{ width: size, height: size }} contentFit="contain" accessibilityIgnoresInvertColors />
    </Animated.View>
  );
}
