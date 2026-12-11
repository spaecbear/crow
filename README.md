# The Crow

A cozy 16-bit side-scroller (Phaser 3 + TypeScript + Vite). See `The Crow game design doc.pdf`.

**Status: MVP step 3.** Home tree hub, the Ashspire level, 10 collectibles, the treasure shelf, cat and car hazards, the dawn-to-dusk timer, color restore and slow time. Next: generations, save/load. Progress is not saved yet (step 5).

## How to play

Start in the nest at the home tree. Fly off the right edge to reach Ashspire. Grab a shiny (E) and carry it back: fly off Ashspire's left edge, then land in the nest to put it on the shelf. You can carry one thing at a time. A cat or car knocks you down a level and makes you drop what you carry. The sun bar shows the day; at dusk you glide home automatically with whatever you hold. The day clock only runs while you are out in Ashspire.

Each of the three grey objects (river stone, feather, mug lid) you bring home fills a pip under the stamina bar and brings back the cool blues of sky and stone. With all three, silver highlights appear and slow time unlocks: 1.5 s of the world at 0.3x speed while you fly at full speed, then a 10 s cooldown (the bar beside the pips).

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
| Slow time (after Grey band) | Shift | slow button, or two-finger tap on the right half |
| Debug readout | ` or F1 | |

Stamina refills only while perched. Walking off a perch gives 100 ms of coyote time for a free takeoff. Holding flap lets you pass through perches; the ground always catches you.

## Tuning

All flight numbers are in `src/config.ts` (`FLIGHT`, `ZONES`, `CAMERA`), along with `SLOW_TIME`. The flight code is `src/systems/crow.ts`.

## Layout

- `src/data/regions.json`: level layouts (trees, houses, wires, updrafts, gusts, cats, item spawns) and exits
- `src/data/*.json`: also bands, items (names and flavor text), hatchlings
- `src/scenes/LevelScene.ts`: one scene that runs any region, plus HUD and shelf
- `src/systems/world.ts`: builds a region's art and perches from its layout
- `src/systems/hazards.ts`: cat and car lane
- `src/systems/restorePipeline.ts`: the color shader. The world is drawn in full color and desaturated; each band restores its own hue range (Grey = blues, Green, Red, Gold, Violet), plus the silver sweep and the slow-time look
- `src/systems/sprites.ts`: generated placeholder crow, split into body, eyes, tips and sheen layers
- `src/systems/input.ts`: unified keyboard and touch input
