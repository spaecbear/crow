import itemsData from '../data/items.json';
import hatchlingsData from '../data/hatchlings.json';
import type { CrowData, LineageEntry } from './lineage';
import { state } from './state';

// Versioned localStorage save. Bump SAVE_VERSION when the shape changes and
// add a step to migrate() that upgrades the previous version.
const KEY = 'the-crow.save';
export const SAVE_VERSION = 1;

export interface SaveV1 {
  version: 1;
  savedAt: number;
  shelf: string[];
  carried: string | null;
  dayT: number;
  day: number;
  season: number;
  crow: CrowData;
  lineage: LineageEntry[];
  clutch: CrowData[] | null;
  points: number;
  achievements: string[];
  bag: string[];
  revealed: string[];
}

const itemIds = new Set((itemsData as { id: string }[]).map(i => i.id));
const typeIds = new Set((hatchlingsData as { id: string }[]).map(h => h.id));
const num = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? v : d);
const str = (v: unknown, d: string) => (typeof v === 'string' && v ? v : d);

function cleanCrow(c: any, gen = 1): CrowData {
  return {
    name: str(c?.name, 'Soot'),
    type: typeIds.has(c?.type) ? c.type : 'common',
    mutation: c?.mutation === 'patch' || c?.mutation === 'crest' ? c.mutation : null,
    gen: num(c?.gen, gen),
    found: Array.isArray(c?.found) ? c.found.filter((i: unknown) => itemIds.has(i as string)) : [],
  };
}

/** Upgrade any older or partial save to the current version. Returns null if unusable. */
export function migrate(raw: any): SaveV1 | null {
  if (!raw || typeof raw !== 'object') return null;
  let d = { ...raw };
  // Version 0 (no version field) had the same fields; anything missing gets a default below.
  if (d.version === undefined) d.version = 1;
  if (d.version > SAVE_VERSION) return null; // saved by a newer build
  // Future: if (d.version === 1) { d = upgradeV1toV2(d); }

  const shelf: string[] = Array.isArray(d.shelf) ? [...new Set<string>(d.shelf.filter((i: string) => itemIds.has(i)))] : [];
  const carried = itemIds.has(d.carried) && !shelf.includes(d.carried) ? d.carried : null;
  return {
    version: 1,
    savedAt: num(d.savedAt, Date.now()),
    shelf,
    carried,
    dayT: num(d.dayT, 0) >= 0 && num(d.dayT, 0) < 0.95 ? num(d.dayT, 0) : 0,
    day: Math.max(1, num(d.day, 1)),
    season: Math.max(1, num(d.season, 1)),
    crow: cleanCrow(d.crow),
    points: Math.max(0, num(d.points, 0)),
    achievements: Array.isArray(d.achievements) ? [...new Set<string>(d.achievements.filter((a: unknown) => typeof a === 'string'))] : [],
    bag: Array.isArray(d.bag) ? d.bag.filter((i: string) => itemIds.has(i)) : [],
    revealed: Array.isArray(d.revealed) ? [...new Set<string>(d.revealed.filter((i: string) => itemIds.has(i)))] : [],
    lineage: Array.isArray(d.lineage)
      ? d.lineage.map((l: any) => ({ ...cleanCrow(l), bestFind: itemIds.has(l?.bestFind) ? l.bestFind : null }))
          .map(({ found: _f, ...rest }: CrowData & { bestFind: string | null }) => rest)
      : [],
    clutch: Array.isArray(d.clutch) && d.clutch.length === 3 ? d.clutch.map((c: any) => cleanCrow(c, num(d.crow?.gen, 1) + 1)) : null,
  };
}

export function saveGame() {
  const data: SaveV1 = {
    version: 1, savedAt: Date.now(),
    shelf: state.shelf, carried: state.carried, dayT: state.dayT, day: state.day, season: state.season,
    crow: state.crow, lineage: state.lineage, clutch: state.clutch,
    points: state.points, achievements: state.achievements, bag: state.bag, revealed: state.revealed,
  };
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode or storage full: play on */ }
}

export function loadGame(): boolean {
  let raw: unknown = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return false; }
  const d = migrate(raw);
  if (!d) return false;
  Object.assign(state, { shelf: d.shelf, carried: d.carried, dayT: d.dayT, day: d.day, season: d.season, crow: d.crow, lineage: d.lineage, clutch: d.clutch, points: d.points, achievements: d.achievements, bag: d.bag, revealed: d.revealed });
  return true;
}

export function hasSave() {
  try { return migrate(JSON.parse(localStorage.getItem(KEY) ?? 'null')) !== null; } catch { return false; }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
