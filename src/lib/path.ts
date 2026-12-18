/**
 * Today's path, saved on the device: which steps are done, the sticker book and the grown-up
 * settings. Nothing leaves the device.
 *
 * A game started from the path is the "active step". Each celebration in that game counts toward
 * the step's rule (see STEP_RULES); when the rule is met, the step is marked done and the child
 * goes back to the path, where the fox says what comes next.
 */
import { router } from 'expo-router';
import { Storage } from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import type { GameId } from '@/content/learning';
import { STEP_RULES, STICKERS, dayNumber, planFor, type PathLength } from '@/lib/path-plan';

const KEY = 'daily-path-v1';

export type Settings = {
  /** How many steps a path has. */
  length: PathLength;
  /** Whether the full game list is open before today's path is done. */
  freePlayBeforePath: boolean;
  /** The soft melody on the menu screens. */
  music: boolean;
  /** The child's name, set by a grown-up on the welcome screen. Shown, not spoken. */
  childName: string;
  /** Whether the first-launch welcome has been done. */
  welcomed: boolean;
};

type Saved = {
  day: number;
  done: GameId[];
  /** One sticker for each finished path, oldest first. The book only grows. */
  stickers: { day: number; name: string }[];
  settings: Settings;
};

export type PathState = Saved & {
  plan: GameId[];
  /** The step she just finished, so the path can cheer for it once. */
  justFinished: GameId | null;
};

const DEFAULTS: Saved = { day: 0, done: [], stickers: [], settings: { length: 3, freePlayBeforePath: false, music: true, childName: '', welcomed: false } };

function load(): Saved {
  try {
    const raw = Storage.getItemSync(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULTS, ...parsed, settings: { ...DEFAULTS.settings, ...parsed.settings } };
    }
  } catch {
    // A broken save starts fresh rather than stopping the app.
  }
  return DEFAULTS;
}

let saved = load();
let state = build(saved, null);
const listeners = new Set<() => void>();

function build(s: Saved, justFinished: GameId | null): PathState {
  const today = dayNumber();
  // A new day: a fresh path. The sticker book and settings stay.
  const fresh = s.day === today ? s : { ...s, day: today, done: [] };
  return { ...fresh, plan: planFor(today, fresh.settings.length), justFinished };
}

function commit(next: Saved, justFinished: GameId | null = null) {
  saved = next;
  state = build(next, justFinished);
  try {
    Storage.setItemSync(KEY, JSON.stringify({ day: state.day, done: state.done, stickers: state.stickers, settings: state.settings }));
  } catch {
    // Saving can fail on a full device; the path still works for this visit.
  }
  listeners.forEach((listener) => listener());
}

/** The path as it stands, outside React. */
export const getPathState = () => state;

/** The path as it stands. Re-renders when a step finishes or a setting changes. */
export function usePath(): PathState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

/** Starts a fresh day's path if midnight has passed while the app was open. */
export function refreshDay() {
  if (state.day !== dayNumber()) commit(saved);
}

/** The next step to play, or null when today's path is done. */
export const nextStep = (s: PathState) => s.plan.find((id) => !s.done.includes(id)) ?? null;
export const pathDone = (s: PathState) => s.plan.every((id) => s.done.includes(id));

let active: { id: GameId; big: number; small: number } | null = null;

/** Opens a game as a step of the path. */
export function startStep(id: GameId) {
  active = { id, big: 0, small: 0 };
  router.push(`/games/${id}`);
}

/** The game being played as a path step, if any. */
export const activeStep = () => active?.id ?? null;

/** Called when a game screen closes: leaving a step early doesn't finish it. */
export function leaveStep() {
  active = null;
}

/** Counts a celebration toward the active step, and finishes the step when its rule is met. */
export function celebrated(big: boolean) {
  if (!active) return;
  if (big) active.big += 1;
  else active.small += 1;
  const rule = STEP_RULES[active.id] ?? { big: 1 };
  const met = (rule.big !== undefined && active.big >= rule.big) || (rule.small !== undefined && active.small + active.big >= rule.small);
  if (!met) return;
  const id = active.id;
  active = null;
  const done = state.done.includes(id) ? state.done : [...state.done, id];
  let stickers = state.stickers;
  // The whole path done: a surprise sticker for the book.
  if (state.plan.every((step) => done.includes(step)) && !stickers.some((s) => s.day === state.day)) {
    stickers = [...stickers, { day: state.day, name: STICKERS[stickers.length % STICKERS.length] }];
  }
  commit({ ...saved, day: state.day, done, stickers }, id);
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Clears the "just finished" cheer once the path has shown it. */
export function cheered() {
  if (state.justFinished) {
    state = { ...state, justFinished: null };
    listeners.forEach((listener) => listener());
  }
}

/** Changes a grown-up setting. A shorter or longer path keeps the steps already done. */
export function setSettings(change: Partial<Settings>) {
  commit({ ...saved, day: state.day, done: state.done, settings: { ...state.settings, ...change } });
}
