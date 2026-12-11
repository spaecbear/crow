import { Img } from './lib.mjs';

// ---------- Crow ----------
// One set of frames, split into layers. Letters:
//  O outline, B body, H wing highlight, k beak, E eye (body + eye layer),
//  T feather tip (body + tips layer), S sheen (body + sheen layer),
//  P patch spot (highlight + patch layer), C crest (crest layer only).
// The body layer is greyscale so the game can tint it per hatchling
// (multiply): black crows get a dark tint, the albino a near-white one.
// Frames: 0 wings up, 1 mid, 2 down, 3 perched, 4 glide (5 to 8 are built below).
const CROW = [
  [
    '................',
    '..OO............',
    '..OTO...........',
    '...OTO..........',
    '...OHHO...CC....',
    '....OHHO.OOO....',
    '....OHPBOBBBO...',
    '.....OHBBBEBOkk.',
    '..OOOOBSSBBBOk..',
    '.OBBBBBBBBBO....',
    'OTBBBBBBBBO.....',
    '.OOOOOOOOO......',
    '......O.O.......',
    '................',
    '................',
    '................',
  ],
  [
    '................',
    '................',
    '................',
    '................',
    '..........CC....',
    '.........OOO....',
    '........OBBBO...',
    '..OOOO..OBEBOkk.',
    '.OTHHHOOBBBBOk..',
    'OTHHPHBSSBBO....',
    '.OOBBBBBBBBO....',
    '...OBBBBBBO.....',
    '....OOOOOO......',
    '......O.O.......',
    '................',
    '................',
  ],
  [
    '................',
    '................',
    '................',
    '................',
    '..........CC....',
    '.........OOO....',
    '........OBBBO...',
    '........OBEBOkk.',
    '..OOOOOOBBBBOk..',
    '.OBBBSSBBBBBO...',
    'OBBHHPHBBBBO....',
    '.OOOHHHBOOO.....',
    '....OHHO........',
    '.....OTO........',
    '......O.........',
    '................',
  ],
  [
    '................',
    '................',
    '................',
    '................',
    '.........CC.....',
    '.........OOO....',
    '........OBBBO...',
    '........OBEBOkk.',
    '...OOOOOBBBBOk..',
    '..OBBSSSBBBBO...',
    '.OTHHBBBBBBBO...',
    'OTHHHPBBBBBO....',
    'OTOOBBBBBBO.....',
    '.O..OOOOOO......',
    '......O.O.......',
    '.....OO.OO......',
  ],
  [
    '................',
    '................',
    '................',
    '................',
    '..........CC....',
    '.........OOO....',
    '........OBBBO...',
    'OOOOOO..OBEBOkk.',
    'TTHHHHOOBBBBOk..',
    '.OOHHPHBSSBO....',
    '..OBBBBBBBBO....',
    '...OOOOOOOO.....',
    '......O.O.......',
    '................',
    '................',
    '................',
  ],
];

// Extra frames derived from the perched pose:
//  5 walk (stride), 6 walk (hop, body up 1px), 7 landing flare (wings up, legs reaching), 8 blink.
const PERCH = CROW[3];
CROW.push([...PERCH.slice(0, 14), '.....O...O......', '....OO...OO.....']);
CROW.push([...PERCH.slice(1), '................']);
CROW.push([...CROW[0].slice(0, 12), '......O.O.......', '.....O..O.......', '....OO.OO.......', '................']);
CROW.push(PERCH.map(r => r.replace('E', 'B')));

const BODY = { O: '#505050', B: '#c0c0c0', H: '#f4f4f4', k: '#808080', E: '#c0c0c0', T: '#c0c0c0', S: '#c0c0c0', P: '#f4f4f4' };
const W = '#ffffff';
const LAYERS = {
  'crow-body': BODY,
  'crow-eyes': { E: W },
  'crow-tips': { T: W },
  'crow-sheen': { S: W },
  'crow-patch': { P: W },
  'crow-crest': { C: '#c0c0c0' },
};

export function crow() {
  for (const [name, pal] of Object.entries(LAYERS)) {
    const img = new Img(16 * CROW.length, 16);
    CROW.forEach((f, i) => img.grid(i * 16, 0, f, pal));
    // The crest needs its own outline so it reads against the sky.
    if (name === 'crow-crest') {
      CROW.forEach((f, i) => f.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === 'C') img.px(i * 16 + x, y - 1, '#505050');
      })));
    }
    img.save(`${name}.png`);
  }
}

// ---------- Items (8x8 art, auto-outlined to 10x10) ----------
const ITEM_ART = {
  worn_river_stone: [['........', '..aaaa..', '.abbbca.', 'abbbbbca', 'abbbbbba', '.aabbba.', '..aaaa..', '........'], { a: '#4a5468', b: '#8e9cb4', c: '#c8d0dc' }],
  grey_feather: [['......ab', '.....abc', '....abc.', '...abc..', '..abc...', '.abc....', '.a......', 'a.......'], { a: '#4a5468', b: '#8e9cb4', c: '#d4dae4' }],
  pewter_mug_lid: [['........', '..aaaa..', '.abbbca.', 'abbddbca', 'abbddbba', '.abbbba.', '..aaaa..', '...ee...'], { a: '#4a5468', b: '#8e9cb4', c: '#d4dae4', d: '#6a7890', e: '#4a5468' }],
  bottle_cap: [['........', '.a.a.a..', 'aaaaaaa.', 'abbbcba.', 'abbbbba.', 'aaaaaaa.', '.a.a.a..', '........'], { a: '#8a2e26', b: '#e0d8c8', c: '#c25a40' }],
  lost_button: [['........', '..aaaa..', '.abbbca.', '.abdbda.', '.abdbda.', '.abbbba.', '..aaaa..', '........'], { a: '#2e4a7a', b: '#5a80b8', c: '#9ab8e0', d: '#1c2c48' }],
  copper_coin: [['........', '..aaaa..', '.abbcca.', '.abddca.', '.abddba.', '.abbbba.', '..aaaa..', '........'], { a: '#7a4418', b: '#c27838', c: '#f0b070', d: '#9a5a28' }],
  small_key: [['........', '.aa.....', 'abba....', 'abbaaaaa', '.aa.a.ba', '....a..a', '........', '........'], { a: '#8a6a20', b: '#f0c850' }],
  glass_bead: [['........', '........', '...aa...', '..abca..', '..abba..', '...aa...', '........', '........'], { a: '#2a7a5a', b: '#5ac090', c: '#d0f4e0' }],
  tin_ring: [['........', '...aa...', '..abba..', '.ab..ca.', '.ab..ba.', '..abba..', '...aa...', '........'], { a: '#6a7078', b: '#b0b4bc', c: '#f0f4f8' }],
  foil_scrap: [['........', '.aab....', '.abcaa..', '..acbba.', '.aabcba.', '..aaab..', '....a...', '........'], { a: '#8a8e98', b: '#c8ccd4', c: '#f4f6fa' }],
  watch_hand: [['.......a', '......ab', '.....ab.', '....ab..', '...ab...', '.aab....', 'abca....', '.aa.....'], { a: '#4a5468', b: '#c8d0dc', c: '#f4f6fa' }],
  silver_thimble: [['........', '..aaaa..', '.abcbca.', '.acbcba.', '.abcbca.', 'abbbbbba', 'aaaaaaaa', '........'], { a: '#4a5468', b: '#9aa6bc', c: '#e4e8f0' }],
  bell_clapper: [['...aa...', '...ab...', '...ab...', '...ab...', '..abba..', '.abbcba.', '.abbbba.', '..aaaa..'], { a: '#4a5468', b: '#8e9cb4', c: '#e4e8f0' }],
  chalk_stub: [['........', '........', '.....aa.', '....abba', '...abba.', '..abba..', '..aaa...', '........'], { a: '#8a8478', b: '#f4f0e4' }],
  slate_chip: [['........', '...aaa..', '..abbba.', '.abbcbba', '.abbbba.', '..aaaa..', '........', '........'], { a: '#2a2e3a', b: '#4e5468', c: '#7a8298' }],
  pewter_spoon: [['......aa', '.....abb', '.....abb', '....aaa.', '...a....', '..a.....', '.a......', 'a.......'], { a: '#5a6070', b: '#b0b8c4' }],
  blue_marble: [['........', '..aaaa..', '.abbcca.', '.abdbca.', '.abbdba.', '.abbbba.', '..aaaa..', '........'], { a: '#1c3a7a', b: '#3a6ad0', c: '#c0d8ff', d: '#f0c040' }],
  ember_glass: [["........", "...aa...", "..abba..", ".abccba.", ".abccba.", "..abba..", "...aa...", "........"], {"a": "#7a1e18", "b": "#d9503f", "c": "#ffb070"}],
  red_ribbon: [[".aa..aa.", "abba.aba", ".abbaba.", "..abba..", "..abba..", ".ab..ba.", "ab....ba", "a......a"], {"a": "#6a1a18", "b": "#d9503f"}],
  kiln_brick: [["........", "aaaaaaaa", "abbbbbca", "abbbbbba", "abcbbbba", "abbbbbba", "aaaaaaaa", "........"], {"a": "#5a1e14", "b": "#b84a30", "c": "#e88a60"}],
  wheat_ear: [["...a....", "..aba...", "..aba...", ".abab...", "..aba...", ".abab...", "...a....", "...a...."], {"a": "#8a6a20", "b": "#e8b84a"}],
  gold_tooth: [["........", ".aaaaaa.", "abbbbcba", "abbbbbba", ".abbbba.", ".ab..ba.", ".aa..aa.", "........"], {"a": "#7a5a10", "b": "#e8b84a", "c": "#fff0b0"}],
  honey_jar_lid: [["........", "..aaaa..", ".abbbca.", "abbbbbca", "abbbbbba", "aaaaaaaa", "........", "........"], {"a": "#7a5010", "b": "#d8a030", "c": "#ffe090"}],
  violet_lens: [["........", "..aaaa..", ".abccba.", "abcccbba", "abbcbbba", ".abbbba.", "..aaaa..", "........"], {"a": "#3a1e5a", "b": "#9a6ad0", "c": "#e0c8ff"}],
  moth_wing: [["a.......", "aba.....", "abba..a.", "abbbaaba", "abbcbbba", ".abbbba.", "..aaaa..", "........"], {"a": "#3a1e5a", "b": "#8a5ac0", "c": "#e0c8ff"}],
  dusk_bell: [["...aa...", "..abba..", ".abbbba.", ".abcbba.", "abbbbbba", "aaaaaaaa", "...aa...", "........"], {"a": "#3a1e5a", "b": "#9a6ad0", "c": "#e0c8ff"}],
  clay_pipe: [["........", "........", "a.......", "abaaaaa.", ".abbbbba", "..aaaaba", ".....aa.", "........"], {"a": "#6a6058", "b": "#d8d0c4"}],
  acorn_cap: [["........", "..aaaa..", ".abbbba.", "abcbcbba", ".aaaaaa.", "..abba..", "...aa...", "........"], {"a": "#4a3018", "b": "#8a6030", "c": "#b08850"}],
  tiny_bell: [["...a....", "..aba...", ".abbba..", ".abcba..", "abbbbba.", "aaaaaaa.", "...a....", "........"], {"a": "#6a6a6a", "b": "#b8b8b8", "c": "#f0f0f0"}],
  amethyst_chip: [["........", "....aa..", "...abca.", "..abbca.", ".abbbba.", ".abbba..", "..aaa...", "........"], {"a": "#3a1e5a", "b": "#9a6ad0", "c": "#e0c8ff"}],
  plum_stone: [["........", "...a....", "..abaa..", ".abbbca.", ".abbbba.", ".abbbba.", "..aaaa..", "........"], {"a": "#3a1e5a", "b": "#7a4aa0", "c": "#c8a0e8"}],
  ink_drop: [["...a....", "...a....", "..aba...", ".abbba..", ".abbca..", ".abbba..", "..aaa...", "........"], {"a": "#08060c", "b": "#24202e", "c": "#ffffff"}],
  jet_bead: [["........", "..aaaa..", ".abbbca.", ".abbbba.", ".abbbba.", ".abbbba.", "..aaaa..", "........"], {"a": "#08060c", "b": "#24202e", "c": "#ffffff"}],
  soot_quill: [[".......a", "......ab", ".....abc", "....abb.", "...abb..", "..abb...", ".a......", "a......."], {"a": "#08060c", "b": "#24202e", "c": "#ffffff"}],
  night_key: [["........", ".aa.....", "acba....", "abbaaaaa", ".aa.a.ba", "....a..a", "........", "........"], {"a": "#08060c", "b": "#24202e", "c": "#ffffff"}],
  black_pearl: [["........", "...aa...", "..abca..", ".abbbba.", ".abbbba.", "..abba..", "...aa...", "........"], {"a": "#08060c", "b": "#24202e", "c": "#ffffff"}],
  shard_grey: [["....a...", "...aba..", "..abca..", "..abcba.", ".abccba.", ".abbbba.", "..aaaa..", "........"], {"a": "#4a5468", "b": "#9aa6bc", "c": "#f4f6fa"}],
  shard_green: [["....a...", "...aba..", "..abca..", "..abcba.", ".abccba.", ".abbbba.", "..aaaa..", "........"], {"a": "#1e5a2c", "b": "#4ab05a", "c": "#c8f4c0"}],
  shard_red: [["....a...", "...aba..", "..abca..", "..abcba.", ".abccba.", ".abbbba.", "..aaaa..", "........"], {"a": "#6a1a18", "b": "#d9503f", "c": "#ffc0a8"}],
  shard_gold: [["....a...", "...aba..", "..abca..", "..abcba.", ".abccba.", ".abbbba.", "..aaaa..", "........"], {"a": "#7a5a10", "b": "#e8b84a", "c": "#fff0b0"}],
  shard_violet: [["....a...", "...aba..", "..abca..", "..abcba.", ".abccba.", ".abbbba.", "..aaaa..", "........"], {"a": "#3a1e5a", "b": "#9a6ad0", "c": "#e8d8ff"}],
};

export function items() {
  for (const [id, [rows, pal]] of Object.entries(ITEM_ART)) {
    const img = new Img(10, 10);
    img.grid(1, 1, rows, pal);
    img.outline('#1c1824');
    img.save(`item-${id}.png`);
  }
}

// ---------- Cat (3 frames: walk, walk, sit) and car ----------
export function cat() {
  const pal = { o: '#141218', a: '#2c2834', b: '#423c4c', c: '#5a5466', e: '#e8d860', n: '#c87888' };
  const frames = [
    [
      '................',
      '.o.o............',
      '.oao..........o.',
      'oaeao........oa.',
      'nabbao......oa..',
      '.oaaaooooooooa..',
      '..oabbbbbbbbao..',
      '..oabccccccbao..',
      '..oo.oo..oo.oo..',
      '..o..o....o..o..',
    ],
    [
      '................',
      '.o.o............',
      '.oao...........o',
      'oaeao.........oa',
      'nabbao.......oa.',
      '.oaaaooooooooao.',
      '..oabbbbbbbbao..',
      '..oabccccccbao..',
      '...oo.o..o.oo...',
      '...o..o..o..o...',
    ],
    [
      '................',
      '..o.o...........',
      '..oao...........',
      '.oaeao..........',
      '.nabbao.........',
      '..oaaao.........',
      '..oabbbao....o..',
      '..oabcccbaoooa..',
      '..oabcccbbbaao..',
      '...oooooooooo...',
    ],
    // 3: crouch (about to pounce), 4: leap
    [
      '................',
      '................',
      '..............o.',
      '.o.o.........oa.',
      '.oao........oa..',
      'oaeaooooooooao..',
      'nabbabbbbbbbbao.',
      '.oabcccccccccbo.',
      '..oo.oo..oo.oo..',
      '................',
    ],
    [
      '................',
      'o.o.............',
      'oao.............',
      'aeaoooooooooo...',
      'abbabbbbbbbbbaoo',
      'oaabcccccccbao.o',
      '.oo.........oo..',
      'oo...........oo.',
      '................',
      '................',
    ],
  ];
  const img = new Img(16 * frames.length, 10);
  frames.forEach((f, i) => img.grid(i * 16, 0, f, pal));
  img.save('cat.png');
}

export function car() {
  const pal = { o: '#141218', a: '#3e4c6e', b: '#5a6c94', c: '#7e92ba', g: '#a8c4e8', h: '#e0ecf8', l: '#f8e8a0', r: '#c84a3a', w: '#1c1824', x: '#8a8e9a' };
  const rows = [
    '..........................',
    '........oooooooooo........',
    '.......obbggghgggbo.......',
    '......obbgghgggggbbo......',
    '.....obbbgggggggggbbo.....',
    '.ooooobbbbbbbbbbbbbbooooo.',
    'olcccccccccccccccccccccccr',
    'olbbbbbbbbbbbbbbbbbbbbbbbr',
    'oabbbbbbbbbobbbbbbbbbbbbao',
    'oaaaaaaaaaaoaaaaaaaaaaaaao',
    '.oaawwwaaaaaaaaaaaawwwaao.',
    '..oowxwwooooooooooowxwwo..',
    '....www............www....',
    '..........................',
  ];
  const img = new Img(26, 14);
  img.grid(0, 0, rows, pal);
  img.save('car.png');
}

export function fx() {
  const g = new Img(5, 5);
  g.grid(0, 0, ['..a..', '..b..', 'abcba', '..b..', '..a..'], { a: '#ffffff60', b: '#ffffffb0', c: '#ffffff' });
  g.save('glint.png');
  const s = new Img(6, 6);
  s.grid(0, 0, ['.aaa..', 'abbba.', 'abccba', 'abccba', '.abba.', '..aa..'], { a: '#ffffff40', b: '#ffffff80', c: '#ffffffc0' });
  s.save('smoke.png');
  const w = new Img(14, 3);
  w.grid(0, 0, ['....aabbbcc...', 'aabbbccccccbba', '......aabb....'], { a: '#ffffff30', b: '#ffffff70', c: '#ffffffb0' });
  w.save('gust.png');
}

// ---------- Region hazards: farmer (16x24, walk, walk, wind-up, swing), owl (16x12, perched, swoop), slate ----------
const pad = (rows, w) => rows.map(r => r.padEnd(w, '.').slice(0, w));
export function hazards() {
  // Farmer at full detail: 32x40 frames, feet on the bottom row. Drawn facing left.
  const FW = 32, FH = 40;
  const C = { o: '#1c1824', hat: '#c8a050', hatD: '#8a6a30', band: '#5a3a20', skin: '#e0b088', skinD: '#b08060',
    shirt: '#6a7a4a', shirtD: '#4a5a34', strap: '#3a3040', pants: '#4a4058', pantsD: '#342c40', boot: '#3a2a20',
    pole: '#7a5a30', poleD: '#5a3e20', blade: '#d4d8e0', bladeD: '#8a90a0' };
  const line = (img, x0, y0, x1, y1, c, t = 1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); img.rect(x, y, t, t, c); }
  };
  const blade = (img, x, y, dir, down) => {
    // A curved blade from the pole tip.
    for (let i = 0; i < 12; i++) {
      const bx = x + dir * i, by = y + (down ? 1 : -1) * Math.round((i * i) / 30);
      img.px(bx, by, C.blade); img.px(bx, by + (down ? -1 : 1), i > 8 ? C.blade : C.bladeD);
    }
  };
  const farmer = (img, ox, pose) => {
    const step = pose === 0 ? 1 : pose === 1 ? -1 : 0;
    // Scythe behind the body.
    if (pose <= 1) { line(img, ox + 22, 10, ox + 22, 39, C.pole, 2); line(img, ox + 23, 10, ox + 23, 39, C.poleD); blade(img, ox + 22, 10, -1, true); }
    if (pose === 2) { line(img, ox + 6, 4, ox + 26, 30, C.pole, 2); blade(img, ox + 6, 4, 1, false); }
    // Legs and boots.
    img.rect(ox + 12 + step, 30, 3, 7, C.pants); img.rect(ox + 17 - step, 30, 3, 7, C.pantsD);
    img.rect(ox + 11 + step, 37, 5, 3, C.boot); img.rect(ox + 16 - step, 37, 5, 3, C.boot);
    // Body: shirt with overall straps.
    img.rect(ox + 11, 17, 10, 13, C.shirt); img.rect(ox + 11, 17, 2, 13, C.shirtD);
    img.rect(ox + 13, 17, 1, 8, C.strap); img.rect(ox + 18, 17, 1, 8, C.strap);
    img.rect(ox + 11, 25, 10, 5, C.pants);
    // Head and hat (a wide straw brim).
    img.rect(ox + 12, 9, 8, 8, C.skin); img.rect(ox + 12, 15, 8, 2, C.skinD);
    img.px(ox + 13, 12, C.o); img.px(ox + 11, 13, C.skin);
    img.rect(ox + 7, 7, 18, 2, C.hat); img.rect(ox + 11, 3, 10, 4, C.hat); img.rect(ox + 11, 6, 10, 1, C.band);
    img.rect(ox + 7, 8, 18, 1, C.hatD);
    // Arms holding the scythe.
    if (pose <= 1) { img.rect(ox + 19, 18, 3, 8, C.shirtD); img.rect(ox + 20, 25, 3, 3, C.skin); }
    if (pose === 2) { img.rect(ox + 8, 16, 4, 3, C.shirtD); img.rect(ox + 6, 14, 3, 3, C.skin); img.rect(ox + 19, 18, 4, 3, C.shirtD); }
    if (pose === 3) {
      // The swing: arms out front, the pole low and the blade sweeping forward along the ground.
      img.rect(ox + 6, 21, 6, 3, C.shirtD); img.rect(ox + 4, 22, 3, 3, C.skin);
      line(img, ox + 24, 20, ox + 14, 34, C.pole, 2);
      blade(img, ox + 14, 34, -1, false);
    }
  };
  const img = new Img(FW * 4, FH);
  for (let i = 0; i < 4; i++) farmer(img, i * FW, i);
  img.outline(C.o);
  img.save('farmer.png');

  const op = { o: '#141218', a: '#5a4a3a', b: '#8a7458', c: '#c8b090', e: '#f0d040', k: '#141218' };
  const perched = pad(['', '....oo....oo', '....oaooooao', '....oaeakeao', '....oabbbbao', '....obcccbo', '....obcccbo', '....oabbbao', '.....oaaao', '......o.o', '', ''], 16);
  const swoop = pad(['', '', 'oo..........oo', 'oaao.oooo.oaao', '.obaoaeaoaobo', '..oobbbbbboo', '....occco', '.....oco', '......o', '', '', ''], 16);
  const owl = new Img(32, 12);
  owl.grid(0, 0, perched, op); owl.grid(16, 0, swoop, op);
  owl.save('owl.png');

  const slate = new Img(8, 4);
  slate.grid(0, 0, ['oooooooo', 'oaabaaao', 'oaaaabao', 'oooooooo'], { o: '#1c1e28', a: '#4e5468', b: '#7a8298' });
  slate.save('slate.png');
  const spark = new Img(3, 3);
  spark.grid(0, 0, ['.a.', 'aba', '.a.'], { a: '#ff7a2a', b: '#fff0a0' });
  spark.save('spark.png');
}
