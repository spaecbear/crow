import itemsData from '../data/items.json';
import bandsData from '../data/bands.json';

// In-memory game state shared by scenes. Step 5 adds versioned localStorage saves.
export const state = {
  shelf: [] as string[],        // item ids deposited in the nest, in order found
  carried: null as string | null,
  dayT: 0,                      // 0 = dawn, 1 = dusk; only advances while out of the hub
  day: 1,
  pendingToast: null as string | null,
  season: 1,                    // 1..lifespan of the current crow; each completed run is a season
  crow: null as unknown as import('./lineage').CrowData,
  lineage: [] as import('./lineage').LineageEntry[],   // retired crows, oldest first
  shieldUsed: false,            // Green-eyed: first hit of the day is free
  reviveUsed: false,            // Golden-sheen: dusk turns back once a day
  achievements: [] as string[],
  hitToday: false,              // for the 'Not a scratch' achievement
  points: 0,                    // today's points; part of them carry over at dusk
  bag: [] as string[],          // common finds collected this day (lost on a hit, returned at dusk)
  revealed: [] as string[],     // resonant objects that have appeared
  clutch: null as import('./lineage').CrowData[] | null, // eggs waiting to be chosen
};

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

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
