import itemsData from '../data/items.json';
import bandsData from '../data/bands.json';

// In-memory game state shared by scenes. Step 5 adds versioned localStorage saves.
export const state = {
  shelf: [] as string[],        // item ids deposited in the nest, in order found
  carried: null as string | null,
  dayT: 0,                      // 0 = dawn, 1 = dusk; only advances while out of the hub
  day: 1,
  pendingToast: null as string | null,
};

export type BandId = 'grey' | 'green' | 'red' | 'gold' | 'violet';
export const BANDS = bandsData as { id: BandId; name: string; steps: number }[];

/** Resonant objects of a band that are on the shelf. */
export function bandSteps(band: BandId) {
  return state.shelf.filter(id => (itemsData as { id: string; band?: string }[]).find(i => i.id === id)?.band === band).length;
}
export function bandLevel(band: BandId) {
  const b = BANDS.find(x => x.id === band)!;
  return Math.min(1, bandSteps(band) / b.steps);
}
export const bandFull = (band: BandId) => bandLevel(band) >= 1;
