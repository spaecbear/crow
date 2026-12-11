// In-memory game state shared by scenes. Step 5 adds versioned localStorage saves.
export const state = {
  shelf: [] as string[],        // item ids deposited in the nest, in order found
  carried: null as string | null,
  dayT: 0,                      // 0 = dawn, 1 = dusk; only advances while out of the hub
  day: 1,
  pendingToast: null as string | null,
};
