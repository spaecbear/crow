# The Crow

A cozy 16-bit side-scroller (Phaser 3 + TypeScript + Vite). See `The Crow game design doc.pdf`.

**Status: MVP step 2.** Home tree hub, the Ashspire level, 10 collectibles, the treasure shelf, cat and car hazards, and the dawn-to-dusk timer. Next: color restore + slow time, generations, save/load. Progress is not saved yet (step 5).

## How to play

Start in the nest at the home tree. Fly off the right edge to reach Ashspire. Grab a shiny (E) and carry it back: fly off Ashspire's left edge, then land in the nest to put it on the shelf. You can carry one thing at a time. A cat or car knocks you down a level and makes you drop what you carry. The sun bar shows the day; at dusk you glide home automatically with whatever you hold. The day clock only runs while you are out in Ashspire.

The step 1 test room is still available at `?room=flighttest`.

## Run

```bash
npm install
npm run dev
```

Open the printed URL. `--host` is on, so a phone on the same network can open the LAN URL to test touch.

`npm run build` type-checks and writes a static build to `dist/`.

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Flap (costs stamina) | Space / W / Up | Tap right half |
| Glide | Hold Space | Hold right half |
| Steer | A / D or arrows | Drag left thumb |
| Land / perch | Let go of flap over a branch, wire or roof | Same |
| Grab / drop | E | grab button |
| Treasure shelf | T or Tab (A/D to browse) | shelf button |
| Slow time, caw | Shift, Q (later steps) | |
| Debug readout | ` or F1 | |

Stamina refills only while perched. Walking off a perch gives 100 ms of coyote time for a free takeoff. Holding flap lets you pass through perches; the ground always catches you.

## Tuning flight

All flight numbers are in `src/config.ts` (`FLIGHT`, `ZONES`, `CAMERA`). The flight code is `src/systems/crow.ts`.

## Layout

- `src/data/regions.json`: level layouts (trees, houses, wires, updrafts, gusts, cats, item spawns) and exits
- `src/data/*.json`: also bands, items (names and flavor text), hatchlings
- `src/scenes/LevelScene.ts`: one scene that runs any region, plus HUD and shelf
- `src/systems/world.ts`: builds a region's art and perches from its layout
- `src/systems/hazards.ts`: cat and car lane
- `src/systems/sprites.ts`: generated placeholder crow, split into body, eyes, tips and sheen layers
- `src/systems/input.ts`: unified keyboard and touch input
