// Builds the pictures I spy draws its busy places with.
//
//     node scripts/build-spy-sprites.mjs
//
// Each kind of thing in the crowd (src/lib/spy-scene.ts) is drawn with one of a few storybook
// pictures. A source is either a storybook picture (assets/storybook/<name>.jpg) or one made for
// I spy (assets/spy/source/<name>.jpg, generated from assets/spy/subjects.json). Each is cut out
// tight, keeping its own shape, and saved as assets/spy/<name>.png.
//
// It writes src/content/spy-sprites.ts, which the scene drawing loads, and
// src/lib/spy-widths.json, how wide each kind is for its height, which the scene layout uses to
// work out what hides what.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'assets/spy');
const PY = join(ROOT, '.art-venv/bin/python');

/**
 * Every kind in the crowd, and the pictures it can be drawn with. `spy-` names are made for I spy.
 * Only full-body pictures: a head on its own looks like it is floating in the scene.
 */
const KINDS = {
  person: ['spy-person-1', 'spy-person-2', 'spy-person-3', 'spy-person-4', 'spy-person-5', 'spy-person-6', 'spy-person-7', 'spy-person-8'],
  tree: ['tree', 'spy-tree-2'],
  pine: ['spy-pine'],
  bush: ['spy-bush'],
  flower: ['flower', 'spy-flower-2', 'spy-flower-3'],
  dog: ['dog2', 'spy-dog-2'],
  cat: ['cat2', 'spy-cat'],
  duck: ['duck', 'duck2'],
  bird: ['bird'],
  bench: ['spy-bench'],
  lamp: ['spy-lamp'],
  house: ['house', 'spy-house-2', 'spy-house-3'],
  car: ['car', 'spy-car-2', 'van'],
  stall: ['spy-stall'],
  umbrella: ['spy-umbrella'],
  castle: ['spy-castle'],
  crab: ['crab'],
  ball: ['ball'],
  boat: ['boat'],
  swimmer: ['spy-swimmer'],
  barn: ['spy-barn'],
  cow: ['spy-cow'],
  pig: ['spy-pig'],
  sheep: ['sheep'],
  chicken: ['spy-chicken', 'chick'],
  hay: ['spy-hay'],
  tractor: ['spy-tractor'],
  mushroom: ['mushroom'],
  rabbit: ['rabbit2'],
  fox: ['fox'],
  log: ['log'],
  rock: ['spy-rock'],
  snowman: ['snowman'],
  sled: ['spy-sled'],
  slide: ['spy-slide'],
  swing: ['spy-swing'],
  sunflower: ['sunflower'],
  butterfly: ['butterfly'],
  gnome: ['spy-gnome'],
  seafish: ['spy-seafish', 'spy-seafish-2', 'spy-seafish-3'],
  coral: ['spy-coral', 'spy-coral-2'],
  seaweed: ['spy-seaweed'],
  shell: ['shell'],
  turtle: ['turtle', 'turtle2'],
  jellyfish: ['jellyfish'],
  tent: ['spy-tent'],
  campfire: ['spy-campfire'],
  canoe: ['spy-canoe'],
};
/** The things she looks for. */
const TARGETS = ['star', 'heart', 'ladybug', 'strawberry', 'fish'];

function source(name) {
  const own = join(OUT, 'source', `${name}.jpg`);
  if (name.startsWith('spy-')) return own;
  return join(ROOT, 'assets/storybook', `${name}.jpg`);
}

const missing = [];
/** Pink subjects drawn on the pink key: only background joined to the edge is removed. */
/** Storybook pictures on white paper with real gaps (between wheels, between branches) to cut out. */
const CUT_GAPS = new Set(['car', 'tree', 'van']);
const EDGE_KEY = new Set(['spy-pig', 'spy-coral', 'spy-flower-2', 'spy-seafish-3', 'spy-person-7']);

/** Cuts one picture out and returns how wide it is for its height, or null if it isn't made yet. */
function build(name) {
  const from = source(name);
  if (!existsSync(from)) {
    missing.push(name);
    return null;
  }
  const to = join(OUT, `${name}.png`);
  execFileSync(PY, [join(ROOT, 'scripts/cutout.py'), from, to, '--no-square', ...(EDGE_KEY.has(name) ? ['--edge-key'] : []), ...(CUT_GAPS.has(name) ? ['--cut-gaps'] : [])]);
  execFileSync('sips', ['-Z', '320', to], { stdio: 'ignore' });
  const info = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', to]).toString();
  const w = Number(/pixelWidth: (\d+)/.exec(info)[1]);
  const h = Number(/pixelHeight: (\d+)/.exec(info)[1]);
  return Math.round((w / h) * 1000) / 1000;
}

mkdirSync(OUT, { recursive: true });
const aspects = {};
const lines = [
  '// Made by scripts/build-spy-sprites.mjs. Do not edit by hand.',
  '// The storybook pictures I spy draws each kind of thing with, and how wide each is for its height.',
  '',
  'export type SpySprite = { file: number; aspect: number };',
  '',
  'export const SPY_SPRITES: Record<string, SpySprite[]> = {',
];
const widths = {};
for (const [kind, names] of Object.entries(KINDS)) {
  const list = names.map((name) => ({ name, aspect: name in aspects ? aspects[name] : (aspects[name] = build(name)) })).filter((s) => s.aspect !== null);
  // A kind with no pictures yet is left out of the scene drawing until its pictures are made.
  if (!list.length) continue;
  widths[kind] = Math.round((list.reduce((sum, s) => sum + s.aspect, 0) / list.length) * 1000) / 1000;
  lines.push(`  ${kind}: [${list.map((s) => `{ file: require('../../assets/spy/${s.name}.png'), aspect: ${s.aspect} }`).join(', ')}],`);
}
lines.push('};', '', 'export const SPY_TARGET_SPRITES: Record<string, SpySprite> = {');
for (const name of TARGETS) {
  const aspect = name in aspects ? aspects[name] : (aspects[name] = build(name));
  if (aspect !== null) lines.push(`  ${name}: { file: require('../../assets/spy/${name}.png'), aspect: ${aspect} },`);
}
lines.push('};', '');
writeFileSync(join(ROOT, 'src/content/spy-sprites.ts'), lines.join('\n'));
writeFileSync(join(ROOT, 'src/lib/spy-widths.json'), JSON.stringify(widths, null, 2) + '\n');
// Pictures no longer used are removed, so they don't ship with the app.
for (const file of readdirSync(OUT)) {
  if (file.endsWith('.png') && aspects[file.slice(0, -4)] == null) unlinkSync(join(OUT, file));
}
if (missing.length) console.log(`not made yet, left out: ${missing.join(', ')}`);
console.log(`I spy: ${Object.values(aspects).filter((a) => a !== null).length} pictures for ${Object.keys(KINDS).length} kinds and ${TARGETS.length} targets`);
