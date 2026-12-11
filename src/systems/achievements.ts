import itemsData from '../data/items.json';
import bandsData from '../data/bands.json';
import { state, bandFull, BandId } from './state';

// Achievements: each is checked against the save (state) plus a few one-off events.
// Earned ids live in state.achievements and are saved with the game.

type Item = { id: string; rarity: string; band?: string };
const ITEMS = itemsData as Item[];
const ids = (r: string) => ITEMS.filter(i => i.rarity === r).map(i => i.id);
const onShelf = (list: string[]) => list.every(id => state.shelf.includes(id));
const everyCrow = () => [...state.lineage.map(l => l.type), state.crow.type];
const hatched = (type: string) => everyCrow().includes(type);
const findCount = () => state.shelf.filter(id => !['resonant', 'secret', 'spectrum'].includes(ITEMS.find(i => i.id === id)?.rarity ?? '')).length;
const FINDS = ITEMS.filter(i => !['resonant', 'secret', 'spectrum'].includes(i.rarity)).length;

export interface Achievement { id: string; name: string; desc: string; check?: () => boolean }

const band = (id: BandId, name: string): Achievement =>
  ({ id: `band_${id}`, name: `${name} returns`, desc: `Fully restore ${name.toLowerCase()}.`, check: () => bandFull(id) });
const crow = (type: string, name: string): Achievement =>
  ({ id: `crow_${type}`, name, desc: `Hatch a${/^[AEIOU]/.test(name) ? 'n' : ''} ${name} crow.`, check: () => hatched(type) });

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_find', name: 'Shiny', desc: 'Pick up your first find.', check: () => state.shelf.length > 0 },
  { id: 'finds_10', name: 'Magpie habits', desc: 'Collect 10 different finds.', check: () => findCount() >= 10 },
  { id: 'finds_all', name: 'Full shelf', desc: `Collect every everyday find (${FINDS}).`, check: () => findCount() >= FINDS },
  { id: 'first_resonant', name: 'Something remembers', desc: 'Bring a resonant object home.', check: () => ids('resonant').some(id => state.shelf.includes(id)) },
  ...(bandsData as { id: BandId; name: string }[]).map(b => band(b.id, b.name)),
  { id: 'all_colours', name: 'The whole world', desc: 'Restore all five colours.', check: () => (bandsData as { id: BandId }[]).every(b => bandFull(b.id)) },
  { id: 'secrets', name: 'Shadow collector', desc: 'Bring all five secret objects home.', check: () => onShelf(ids('secret')) },
  { id: 'spectrum', name: 'Spectrum', desc: 'Bring all five prism shards home.', check: () => onShelf(ids('spectrum')) },
  { id: 'nest_full', name: 'One of everything', desc: 'Fill the nest with every single find.', check: () => onShelf(ITEMS.map(i => i.id)) },
  crow('greeneyed', 'Green-eyed'), crow('redeyed', 'Red-eyed'), crow('goldensheen', 'Golden-sheen'),
  crow('greyflecked', 'Grey-flecked'), crow('violettouched', 'Violet-touched'), crow('albino', 'Albino'),
  crow('ebony', 'Ebony'), crow('resonant', 'Resonant'),
  { id: 'gen_5', name: 'A small murder', desc: 'Raise five generations.', check: () => state.lineage.length >= 4 },
  { id: 'gen_10', name: 'Old family', desc: 'Raise ten generations.', check: () => state.lineage.length >= 9 },
  { id: 'reach_prism', name: 'The last light', desc: 'Reach The Prism.' },
  { id: 'early_home', name: 'Home before dark', desc: 'Land on the nest before sundown.' },
  { id: 'untouched', name: 'Not a scratch', desc: 'Get through a whole day without a hit.' },
  { id: 'spark', name: 'Sparky', desc: 'Blast something with a spark.' },
  { id: 'shadow_thief', name: 'Shadow thief', desc: 'Snatch a find with a shadow step.' },
  { id: 'shield', name: 'Shrugged off', desc: 'Let a shield take a hit.' },
  { id: 'noon_again', name: 'Noon again', desc: 'Turn dusk back to noon.' },
];

/** Returns achievements newly earned (by state, or by the named event). */
export function checkAchievements(event?: string): Achievement[] {
  const got: Achievement[] = [];
  for (const a of ACHIEVEMENTS) {
    if (state.achievements.includes(a.id)) continue;
    if (a.id === event || (a.check && a.check())) { state.achievements.push(a.id); got.push(a); }
  }
  return got;
}
