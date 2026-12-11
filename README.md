# The Crow

A cozy 16-bit side-scroller (Phaser 3 + TypeScript + Vite). See `The Crow game design doc.pdf`.

**Status: MVP step 1, flight prototype in a test room.** Steps 2 to 5 (Ashspire + hub, color restore + slow time, generations, save/load) come next.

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
| Grab, slow time, caw | E, Shift, Q (placeholders) | On-screen buttons |
| Reset room / debug | R / ` or F1 | |

Stamina refills only while perched. Walking off a perch gives 100 ms of coyote time for a free takeoff. Holding flap lets you pass through perches; the ground always catches you.

## Tuning flight

All flight numbers are in `src/config.ts` (`FLIGHT`, `ZONES`, `CAMERA`). The flight code is `src/systems/crow.ts`, and the test room is `src/scenes/FlightTestScene.ts`.

## Layout

- `src/data/*.json`: bands, items, hatchlings, regions (content, no code changes needed)
- `src/systems/sprites.ts`: generated placeholder crow, split into body, eyes, tips and sheen layers
- `src/systems/input.ts`: unified keyboard and touch input
