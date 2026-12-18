import { describe, expect, it } from '@jest/globals';

import { GAMES } from '@/content/learning';
import { PATH_SLOTS, STEP_RULES, dayNumber, planFor } from '@/lib/path-plan';

const ids = new Set<string>(GAMES.map((g) => g.id));
const days = Array.from({ length: 60 }, (_, i) => 20_000 + i);

describe('daily path', () => {
  it('starts with a warm-up and ends with breathing, every day, at both lengths', () => {
    for (const day of days)
      for (const length of [3, 4] as const) {
        const plan = planFor(day, length);
        expect(plan).toHaveLength(length);
        expect(PATH_SLOTS.warmUp).toContain(plan[0]);
        expect(plan[plan.length - 1]).toBe('breathe');
        expect(new Set(plan).size).toBe(length);
      }
  });

  it('gives the same path for the same day, and a different first game the next day', () => {
    expect(planFor(20_005, 4)).toEqual(planFor(20_005, 4));
    for (const day of days) expect(planFor(day, 3)[0]).not.toBe(planFor(day + 1, 3)[0]);
  });

  it('only uses real games, each with a rule for when its step is done', () => {
    for (const game of Object.values(PATH_SLOTS).flat()) {
      expect(ids.has(game)).toBe(true);
      expect(STEP_RULES[game]).toBeDefined();
    }
  });

  it('counts days in local time', () => {
    const evening = new Date(2026, 11, 17, 23, 30);
    const morning = new Date(2026, 11, 18, 7, 0);
    expect(dayNumber(morning) - dayNumber(evening)).toBe(1);
  });
});
