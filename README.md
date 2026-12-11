# The Crow

A cozy 16-bit side-scroller (Phaser 3 + TypeScript + Vite). See `The Crow game design doc.pdf`.

**Status: MVP complete (steps 1 to 5).** Home tree hub, the Ashspire level, 10 collectibles, the treasure shelf, cat and car hazards, the dawn-to-dusk timer, color restore, slow time, generations with the Lineage Book, a title screen, autosave and placeholder sound.

## How to play

Progress saves automatically (on landing finds in the nest, at dusk, on hatching, every 15 s, and when the tab is hidden or closed). The title screen offers Continue or New lineage (which asks twice before erasing).

Start in the nest at the home tree. Fly off the right edge to reach Ashspire. Grab a shiny (E) and carry it back: fly off Ashspire's left edge, then land in the nest to put it on the shelf. You can carry one thing at a time. A cat or car knocks you down a level and makes you drop what you carry. The sun bar shows the day; at dusk you glide home automatically with whatever you hold. The day clock only runs while you are out in Ashspire.

Each of the three grey objects (river stone, feather, mug lid) you bring home fills a pip under the stamina bar and brings back the cool blues of sky and stone. With all three, silver highlights appear and slow time unlocks: 1.5 s of the world at 0.3x speed while you fly at full speed, then a 10 s cooldown (the bar beside the pips).

Each day you complete is a season (top right shows the season and your crow's name). After its fourth season (third for an albino), the crow lays a clutch of three eggs. You see each hatchling's look and trait and pick one; the old crow retires to the high branch at the top of the home tree. Hatchling types depend on the nest's colors: Common always, Grey-flecked once the Grey band is full (longer slow time), and a rare Albino (strongest slow time, fewer seasons). Some hatchlings have a mutation: a white wing patch or a little crest. The Lineage Book lists every crow with its best find.

Add `?room=flighttest` (the step 1 test room), `?room=home` or `?room=ashspire` to the URL to skip the title.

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
| Lineage Book | L | book button |
| Choose a hatchling | A/D, then E or Space | tap, then tap again |
| Slow time (after Grey band) | Shift | slow button, or two-finger tap on the right half |
| Caw | Q | |
| Sound on/off | M | |
| Debug readout | ` or F1 | |

Stamina refills only while perched. Walking off a perch gives 100 ms of coyote time for a free takeoff. Holding flap lets you pass through perches; the ground always catches you.

## Tuning

All flight numbers are in `src/config.ts` (`FLIGHT`, `ZONES`, `CAMERA`), along with `SLOW_TIME`. Slow-time length per crow is `slowTime` in `hatchlings.json`. The flight code is `src/systems/crow.ts`.

Auto pickup is on by default: fly over a find and it is yours. Press G to turn it off (and back on); the choice is remembered on that device. With it off, press E to grab. A find knocked loose by a hit can't be picked up again for 1.5 seconds.

Down or S (or a downward swipe of the steering thumb) drops through the perch you stand on. The ground still catches you.

The home nest is a wide woven bowl that holds one of every find: up to 36, piled in three staggered rows of 12.

Retired crows (the murder) idle on the top branch of the home tree and caw to greet you each time you land on the nest. Branches are drawn per size (tapered, drooping a little, with knots, a side twig and a leafy tip), and every leaf cluster sits on the trunk's crown or an upper branch tip.

## The Prism (final level)

East of Duskmere, open once Violet is complete. It mixes every hazard: rooftop cats, the car lane, chimney sparks, a farmer, falling slates and owls. Five prism shards (silver, green, red, gold, violet; rarity `spectrum`) are hidden on its high pillars and roofs. They glint, need no points, and are carried home one at a time. With all five in the nest, every clutch holds one Albino egg. The Resonant crow needs no luck: once all five colours are full, every clutch's first egg is a Resonant crow.

## Achievements

30 achievements (`src/systems/achievements.ts`): finds collected, each colour fully restored, all colours, the secrets, the spectrum, a completely full nest, hatching each crow type, five and ten generations, reaching The Prism, and moments like getting home before dark, a day without a hit, a spark, a shadow-step snatch, a shield block and a noon revive. A banner drops in when you earn one. Press L for the Lineage Book, then L again for the achievements page (A/D to turn pages). They are saved and survive starting a new lineage.

## Hazards by area

Each area adds its own danger (a `hazards` list per region in `regions.json`, classes in `src/systems/hazards.ts`):

- Ashspire: rooftop cats and the car lane.
- Emberwick: chimneys puff dark smoke, then throw a burst of sparks up through their updraft (`sparks`: x, up, every).
- Wheatmoor: farmers (32x40 sprites, about two crows tall) walk the field and wind up a scythe swing when you fly low nearby (`farmer`: x1, x2).
- Greywell: loose slates rattle on roof edges when you pass under, then drop; they reset after a few seconds (`slate`: x, up).
- Duskmere: owls sit on pillars and rooftops and swoop at you when you come close (`owl`: x, up).

## Crow abilities

The ability button is Shift (or the touch button above the thumb, bottom right).

- Green-eyed: shrugs off the first hit each day.
- Red-eyed: the button fires a spark burst (`BLAST` in `src/config.ts`) that knocks out every hazard type nearby: cats fly off their roof (back in 12s), cars spin off the road, farmers are knocked flat (6s), owls are startled back to their perch (8s), loose slates shatter (back in 10s) and chimneys are snuffed (8s).
- Golden-sheen: once a day, when dusk arrives, the sun climbs back to noon.
- Grey band (restored later in the game): the button slows time for every crow. Grey-flecked holds it longer.
- Resonant: everything at once. Shrugs off the first hit each day, turns dusk back to noon once a day, and its button fires a spark burst and slows time together.
- Albino: a 3% chance per egg from the very first clutch (no colour needed), and its own speed-up works from day one. Its slow time speeds the crow up instead, so the day burns 3x as fast while it lasts (`ALBINO_DAY_BURN`).

- Ebony: the button does a shadow step, vanishing and reappearing 56px ahead (in the steering direction, mid-air too), with a moment untouchable (`SHADOW_STEP`). Any find it passes through on the way is picked up (resonant, secret and spectrum objects only if the beak is empty). Ebony has no color: one secret object is hidden in each area (ink drop, jet bead, soot quill, night key, black pearl, rarity `secret`). They never glint and need no points. Carry each home; with all five in the nest, every clutch holds one Ebony egg.

Band order is now Green, Red, Gold, Grey, Violet. Resonant objects per area grow as you go: Ashspire 1, Emberwick 2, Wheatmoor 3, Greywell 4, Duskmere 5 (`steps` in `bands.json`). Point targets climb too: 6, 8, 9, 10, 11. Ashspire's resonant objects restore Green.

Regions run east in color order, each behind the last: Ashspire (Green), Emberwick (Red), Wheatmoor (Gold), Greywell (Grey), Duskmere (Violet). An exit with `requires` stays shut until all of the current region's resonant objects are home in the nest (the message shows how many so far) (`blocked` is the message shown). Leaving home flies straight to the frontier, the furthest region you have opened, so a short day is spent there and not in transit. A resonant object you are still carrying at dusk comes home with you; land on the nest to place it. A roof's landing line is 6px above the house height, so an item on a roof needs `up` of at least `h + 6`.

## The day loop

- Each day lasts `dayLength` seconds, set per crow type in `hatchlings.json`: a common crow gets 60s, rarer crows get more.
- Picking up a common find scores points right away: common 1, uncommon 2, rare 4 (`SCORE` in `src/config.ts`).
- When you reach a region's `pointsToReveal` (Ashspire: 8), those points are spent and the next hidden resonant object appears with a hum. Carry it home to the nest: only resonant objects restore color, and that color unlocks new crow types in later clutches.
- A cat or car hit drops the resonant object you carry, or else your last find and its points.
- Land on the nest before sundown and the day ends early: you keep every point and a new day starts.
- Caught out at dusk, only half your points carry over (`keepAtDusk`). Either way the finds go back to their spots for the next day.

## Art

- Crow sheet frames: 0-2 flap, 3 perched, 4 glide, 5-6 walk, 7 landing flare, 8 blink.
- Cat frames: 0-1 walk, 2 sit, 3 crouch, 4 leap. Cats stalk a crow on their roof, crouch, then pounce.
- House options in `regions.json`: `"dormers": [dx, ...]` and `"balcony": {"dx", "up", "w"}`. Both are extra landing spots.
- The title screen's color follows the bands you have restored; a new lineage starts grey.

All art is real PNG files in `public/assets/`, so an artist can open and replace any of them. They are drawn pixel by pixel by `tools/make-art.mjs` (definitions in `tools/art/`: `characters.mjs` for the crow, items, cat and car; `world.mjs` for tiles, props and backgrounds; `font.mjs` for the 5x7 pixel font). After editing a definition, run:

```bash
npm run art
```

Things to know when replacing art:
- The world is painted in full color and the color shader desaturates it, so draw in real colors. Each band brings back its own hues (Grey restores blues).
- The crow is six layered 16x16 sheets (`crow-body`, `-eyes`, `-tips`, `-sheen`, `-patch`, `-crest`), five frames each: wings up, mid, down, perched, glide. The body is greyscale because each hatchling tints it (`colors` in `hatchlings.json`).
- `sky.png` is greyscale too; the time of day tints it.
- Walls, roofs, bark, branches, street, grass and the background layers tile, so keep their edges seamless.

## Layout

- `src/data/regions.json`: level layouts (trees, houses, wires, updrafts, gusts, cats, item spawns) and exits
- `src/data/hatchlings.json`: hatchling types: requirements, rarity, colors, lifespan, slow-time length
- `src/data/*.json`: also bands, items (names and flavor text)
- `src/systems/lineage.ts`: clutches, names, mutations, best find
- `src/systems/panels.ts`: clutch picker and Lineage Book
- `src/systems/text.ts`: pixel font text helper (`txt()`)
- `src/systems/sprites.ts`: loads everything in `public/assets`
- `src/systems/save.ts`: versioned localStorage save (`the-crow.save`) and `migrate()`. Bump `SAVE_VERSION` and add an upgrade step in `migrate()` whenever the save shape changes
- `src/systems/sfx.ts`: placeholder WebAudio sounds (flap, pickup, deposit, hit, caw, resonant hum)
- `src/scenes/TitleScene.ts`: title, Continue / New lineage
- `src/scenes/LevelScene.ts`: one scene that runs any region, plus HUD and shelf
- `src/systems/world.ts`: builds a region's art and perches from its layout
- `src/systems/hazards.ts`: cat and car lane
- `src/systems/restorePipeline.ts`: the color shader. The world is drawn in full color and desaturated; each band restores its own hue range (Grey = blues, Green, Red, Gold, Violet), plus the silver sweep and the slow-time look
- `src/systems/sprites.ts`: generated placeholder crow, split into body, eyes, tips and sheen layers
- `src/systems/input.ts`: unified keyboard and touch input
