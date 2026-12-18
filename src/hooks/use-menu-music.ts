import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { startMusic, stopMusic } from '@/lib/audio';
import { usePath } from '@/lib/path';

/** Plays the background melody while this menu screen is showing, unless a grown-up turned it off. */
export function useMenuMusic() {
  const { settings } = usePath();
  useFocusEffect(
    useCallback(() => {
      if (settings.music) startMusic();
      else stopMusic();
    }, [settings.music]),
  );
}
