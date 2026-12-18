import { beforeEach, describe, expect, it, jest } from '@jest/globals';

// The store and navigation, without a phone: an in-memory key-value store and a router spy.
const mockMemory = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: { getItemSync: (k: string) => mockMemory.get(k) ?? null, setItemSync: (k: string, v: string) => void mockMemory.set(k, v) },
}));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: () => mockBack(), canGoBack: () => true, replace: jest.fn() } }));

type PathModule = typeof import('@/lib/path');
const fresh = (): PathModule => {
  let mod!: PathModule;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- a fresh copy of the store per test
    mod = require('@/lib/path');
  });
  return mod;
};
const snapshot = (mod: PathModule) => mod.getPathState();

describe('daily path store', () => {
  beforeEach(() => {
    mockMemory.clear();
    mockBack.mockClear();
  });

  it('finishes a step on its rule, goes back to the path, and gives a sticker for the whole path', () => {
    const path = fresh();
    const plan = snapshot(path).plan;
    for (const id of plan) {
      path.startStep(id);
      path.celebrated(false); // a small celebration doesn't finish a big-rule step...
      path.celebrated(true);
      path.celebrated(true);
      path.celebrated(true); // ...and the most any rule needs is three
    }
    const s = snapshot(path);
    expect(s.done).toEqual(plan);
    expect(path.pathDone(s)).toBe(true);
    expect(s.stickers).toHaveLength(1);
    expect(mockBack).toHaveBeenCalledTimes(plan.length);
  });

  it('does nothing for a game played outside the path, or one left early', () => {
    const path = fresh();
    path.celebrated(true);
    const first = snapshot(path).plan[0];
    path.startStep(first);
    path.leaveStep();
    path.celebrated(true);
    expect(snapshot(path).done).toEqual([]);
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('keeps stickers and settings but starts a fresh path on a new day', () => {
    const path = fresh();
    for (const id of snapshot(path).plan) {
      path.startStep(id);
      for (let i = 0; i < 4; i++) path.celebrated(true);
    }
    path.setSettings({ length: 4 });
    const saved = JSON.parse(mockMemory.get('daily-path-v1')!);
    mockMemory.set('daily-path-v1', JSON.stringify({ ...saved, day: saved.day - 1 }));
    const tomorrow = snapshot(fresh());
    expect(tomorrow.done).toEqual([]);
    expect(tomorrow.stickers).toHaveLength(1);
    expect(tomorrow.settings.length).toBe(4);
    expect(tomorrow.plan).toHaveLength(4);
  });
});
