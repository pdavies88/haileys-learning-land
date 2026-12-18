/**
 * The daily path: which games make up today's path, and when a step counts as done. Plain data
 * and functions, so it can be tested without a phone.
 *
 * Every day runs in the same order: a warm-up game, one or two learning games, then breathing to
 * calm down. The games inside each slot change from day to day, so the routine stays the same
 * while the content stays fresh.
 */
import type { GameId } from '@/content/learning';

export { STICKERS } from '@/content/learning';

/** Games for each slot of the path. Each one has a clear end, so a step can finish on its own. */
export const PATH_SLOTS = {
  warmUp: ['catch', 'ispy', 'balance', 'redlight', 'snail'],
  read: ['letters', 'sight-words', 'sounds'],
  numbers: ['counting', 'chef'],
  think: ['puzzles', 'memory', 'quest', 'follow'],
  calm: ['breathe'],
} as const satisfies Record<string, readonly GameId[]>;

export type PathLength = 3 | 4;

/**
 * When a step is done: after this many big celebrations (the end of a round) or small ones (one
 * right answer, one traced letter). Each rule aims for a step of about three minutes.
 */
export const STEP_RULES: Partial<Record<GameId, { big?: number; small?: number }>> = {
  catch: { big: 1 },
  ispy: { big: 2 },
  balance: { big: 3 },
  redlight: { big: 1 },
  snail: { big: 1 },
  letters: { small: 3 },
  'sight-words': { big: 1 },
  sounds: { big: 1 },
  counting: { big: 1 },
  chef: { big: 1 },
  puzzles: { big: 1 },
  memory: { big: 1 },
  quest: { big: 1 },
  follow: { small: 4 },
  breathe: { big: 1 },
};

/** The day as a whole number, in local time, so a new path starts at midnight where she lives. */
export function dayNumber(date = new Date()) {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
}

const pick = <T>(list: readonly T[], day: number, offset = 0) => list[(day + offset) % list.length];

/**
 * Today's path. Three steps: warm-up, one learning game, breathing. Four steps: warm-up, reading,
 * numbers or thinking (turn about), breathing. The same day always gives the same path.
 */
export function planFor(day: number, length: PathLength): GameId[] {
  const warmUp = pick(PATH_SLOTS.warmUp, day);
  const calm = pick(PATH_SLOTS.calm, day);
  if (length === 3) {
    // One learning game, taking reading, numbers and thinking in turn.
    const kind = (['read', 'numbers', 'think'] as const)[day % 3];
    return [warmUp, pick(PATH_SLOTS[kind], Math.floor(day / 3)), calm];
  }
  const second = day % 2 === 0 ? pick(PATH_SLOTS.numbers, Math.floor(day / 2)) : pick(PATH_SLOTS.think, Math.floor(day / 2));
  return [warmUp, pick(PATH_SLOTS.read, day, 1), second, calm];
}
