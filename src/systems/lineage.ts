import hatchlingsData from '../data/hatchlings.json';
import itemsData from '../data/items.json';
import type { CrowLook } from './crow';
import { bandFull, BandId, state } from './state';

export interface HatchlingDef {
  tier: number; id: string; name: string; requires: BandId[]; chance: number; secret?: boolean;
  ability: string; look: string; lifespan: number; dayLength: number; slowTime: number;
  colors: { body: string; eyes: string; tips: string | null; sheen: string | null };
}
export const HATCHLINGS = hatchlingsData as HatchlingDef[];

export type Mutation = 'patch' | 'crest' | null;
export interface CrowData {
  name: string;
  type: string;        // hatchling id
  mutation: Mutation;
  gen: number;
  found: string[];     // items this crow brought home
}
export interface LineageEntry { name: string; type: string; mutation: Mutation; gen: number; bestFind: string | null }

const NAMES = ['Soot', 'Pepper', 'Ink', 'Cinder', 'Sable', 'Wick', 'Flint', 'Tallow', 'Rook', 'Bramble', 'Smudge',
  'Quill', 'Pebble', 'Ember', 'Hush', 'Moth', 'Sorrel', 'Thimble', 'Slate', 'Juniper', 'Nib', 'Ash', 'Clove', 'Wren'];

export const hatchling = (id: string) => HATCHLINGS.find(h => h.id === id)!;
const hex = (c: string) => parseInt(c.slice(1), 16);

export function lookFor(c: { type: string; mutation: Mutation }): CrowLook {
  const col = hatchling(c.type).colors;
  return {
    body: hex(col.body), eyes: hex(col.eyes),
    tips: col.tips ? hex(col.tips) : null, sheen: col.sheen ? hex(col.sheen) : null,
    patch: c.mutation === 'patch', crest: c.mutation === 'crest', rainbow: c.type === 'resonant',
  };
}

export const MUTATION_TEXT: Record<string, string> = { patch: 'White wing patch', crest: 'A little crest' };

function pickName(taken: string[]) {
  const free = NAMES.filter(n => !taken.includes(n));
  const pool = free.length ? free : NAMES;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Hatchling types the nest's restored colors allow. Common is always possible. */
/** The five secret objects, one hidden in each area; all of them in the nest unlock Ebony. */
export const SECRET_ITEMS = (itemsData as { id: string; rarity: string }[]).filter(i => i.rarity === 'secret').map(i => i.id);
export const secretsFound = () => SECRET_ITEMS.filter(id => state.shelf.includes(id)).length;

/** The five prism shards of the final level; all of them home guarantee an Albino egg. */
export const SPECTRUM_ITEMS = (itemsData as { id: string; rarity: string }[]).filter(i => i.rarity === 'spectrum').map(i => i.id);
export const spectrumFound = () => SPECTRUM_ITEMS.filter(id => state.shelf.includes(id)).length;

export function availableTypes() {
  return HATCHLINGS.filter(h => !h.secret && h.chance > 0 && h.requires.every(b => bandFull(b)));
}

/** A clutch of three. Each egg rolls a type the nest allows (rare ones by chance) and maybe a mutation. */
export function makeClutch(gen: number, taken: string[]): CrowData[] {
  const types = availableTypes();
  const common = types.filter(t => t.chance >= 1);
  const rare = types.filter(t => t.chance < 1);
  const eggs: CrowData[] = [];
  for (let i = 0; i < 3; i++) {
    let type = common[Math.floor(Math.random() * common.length)];
    // Make sure the best tier the nest allows shows up at least once.
    if (i === 0) type = common.reduce((a, b) => (b.tier > a.tier ? b : a));
    for (const r of rare) if (Math.random() < r.chance) type = r;
    const roll = Math.random();
    const mutation: Mutation = roll < 0.1 ? 'patch' : roll < 0.2 ? 'crest' : null;
    const name = pickName([...taken, ...eggs.map(e => e.name)]);
    eggs.push({ name, type: type.id, mutation, gen, found: [] });
  }
  // Every secret object home: one egg is always Ebony.
  if (secretsFound() === SECRET_ITEMS.length) eggs[1].type = 'ebony';
  // The whole spectrum home: one egg is always Albino.
  if (spectrumFound() === SPECTRUM_ITEMS.length) eggs[2].type = 'albino';
  return Phaser_shuffle(eggs);
}

function Phaser_shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const RANK: Record<string, number> = { common: 0, uncommon: 1, rare: 2, resonant: 3, secret: 4, spectrum: 4 };
export function bestFind(found: string[]): string | null {
  let best: string | null = null, br = -1;
  for (const id of found) {
    const r = RANK[(itemsData as { id: string; rarity: string }[]).find(i => i.id === id)?.rarity ?? 'common'];
    if (r > br) { br = r; best = id; }
  }
  return best;
}

export function firstCrow(): CrowData {
  return { name: pickName([]), type: 'common', mutation: null, gen: 1, found: [] };
}
