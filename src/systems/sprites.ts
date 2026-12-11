import Phaser from 'phaser';

// Placeholder pixel art generated at boot. The crow is split into layers
// (body, eyes, tips, sheen) so hatchling variants can tint/swap each one.
// Each frame is a 16x16 grid of chars; '.' is transparent.

const BODY_FRAMES: string[][] = [
  // 0: wings up
  [
    '................', '................', '...##...........', '....##..........',
    '.....##.........', '......###.......', '.......####.###.', '......########>.',
    '...##########...', '..#########.....', '...######.......', '......#.#.......',
    '................', '................', '................', '................',
  ],
  // 1: wings mid
  [
    '................', '................', '................', '................',
    '................', '.......#........', '......####.###..', '...##########>..',
    '..###########...', '...#########....', '....######......', '......#.#.......',
    '................', '................', '................', '................',
  ],
  // 2: wings down
  [
    '................', '................', '................', '................',
    '................', '................', '..........###...', '...##########>..',
    '..###########...', '....#######.....', '.....#####......', '.....####.......',
    '......##........', '................', '................', '................',
  ],
  // 3: perched / folded
  [
    '................', '................', '................', '................',
    '................', '................', '.........###....', '........#####>..',
    '......######....', '....#######.....', '...#######......', '..######........',
    '.......#.#......', '.......#.#......', '................', '................',
  ],
];

// Eye pixel per frame (x,y), tip pixels for feather tips, sheen streak.
const EYE: [number, number][] = [[12, 6], [12, 6], [12, 6], [11, 6]];
const TIPS: [number, number][][] = [
  [[3, 2], [4, 3], [2, 9]],
  [[3, 7], [2, 8], [3, 9]],
  [[6, 12], [5, 11], [2, 8]],
  [[2, 11], [3, 11], [4, 10]],
];
const SHEEN: [number, number][][] = [
  [[7, 7], [8, 7], [9, 7]],
  [[6, 7], [7, 7], [8, 7]],
  [[6, 7], [7, 7], [8, 7]],
  [[8, 7], [9, 7], [10, 7]],
];

const PATCH: [number, number][][] = [
  [[5, 4], [6, 5], [4, 3]],
  [[5, 8], [6, 8], [4, 8]],
  [[6, 10], [7, 10], [6, 9]],
  [[6, 9], [7, 9], [5, 9]],
];

function makeSheet(scene: Phaser.Scene, key: string, painter: (f: number, set: (x: number, y: number, c: string) => void) => void) {
  const tex = scene.textures.createCanvas(key, 16 * 4, 16)!;
  const ctx = tex.getContext();
  for (let f = 0; f < 4; f++) {
    painter(f, (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(f * 16 + x, y, 1, 1); });
    tex.add(f, 0, f * 16, 0, 16, 16);
  }
  tex.refresh();
}

export function generateSprites(scene: Phaser.Scene) {
  makeSheet(scene, 'crow-body', (f, set) => {
    BODY_FRAMES[f].forEach((row, y) => [...row].forEach((ch, x) => {
      // Body is drawn white so each hatchling tints it (black, albino, ...).
      if (ch === '#') set(x, y, '#ffffff');
      if (ch === '>') set(x, y, '#b8b8c0'); // beak
    }));
  });
  makeSheet(scene, 'crow-eyes', (f, set) => set(EYE[f][0], EYE[f][1], '#ffffff'));
  makeSheet(scene, 'crow-tips', (f, set) => TIPS[f].forEach(([x, y]) => set(x, y, '#ffffff')));
  makeSheet(scene, 'crow-sheen', (f, set) => SHEEN[f].forEach(([x, y]) => set(x, y, '#ffffff')));
  // Mutation layers.
  makeSheet(scene, 'crow-patch', (f, set) => PATCH[f].forEach(([x, y]) => set(x, y, '#ffffff')));
  makeSheet(scene, 'crow-crest', (f, set) => {
    const hx = EYE[f][0] - 1;
    [[hx, 5], [hx, 4], [hx + 1, 4], [hx - 1, 5]].forEach(([x, y]) => set(x, y, '#ffffff'));
  });

  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff).fillRect(0, 0, 1, 1);
  g.generateTexture('px', 1, 1);
  g.destroy();
}

// 8x8 item icons. Letters map to colors in ITEM_COLORS.
const ITEM_ART: Record<string, string[]> = {
  worn_river_stone: ['........', '..aaaa..', '.abbbba.', 'abbbbbba', 'abbbbbba', '.abbbba.', '..aaaa..', '........'],
  grey_feather:     ['......a.', '.....ab.', '....ab..', '...ab...', '..ab....', '.ab.....', 'a.......', '........'],
  pewter_mug_lid:   ['........', '..aaaa..', '.abbbba.', 'abbccbba', 'abbccbba', '.abbbba.', '..aaaa..', '........'],
  bottle_cap:       ['........', '.a.a.a..', 'aaaaaaa.', 'abbbbba.', 'abbbbba.', 'aaaaaaa.', '.a.a.a..', '........'],
  lost_button:      ['........', '..aaaa..', '.abbbba.', '.abcbca.', '.abcbca.', '.abbbba.', '..aaaa..', '........'],
  copper_coin:      ['........', '..aaaa..', '.abbbba.', '.abccba.', '.abccba.', '.abbbba.', '..aaaa..', '........'],
  small_key:        ['........', '.aa.....', 'a..a....', 'a..aaaaa', '.aa..a.a', '........', '........', '........'],
  glass_bead:       ['........', '........', '...aa...', '..abba..', '..abba..', '...aa...', '........', '........'],
  tin_ring:         ['........', '...aa...', '..a..a..', '.a....a.', '.a....a.', '..a..a..', '...aa...', '........'],
  foil_scrap:       ['........', '.aab....', '.abbaa..', '..abbba.', '.aabbba.', '..aaab..', '....a...', '........'],
};
const ITEM_COLORS: Record<string, Record<string, string>> = {
  worn_river_stone: { a: '#5c6068', b: '#8c929a' },
  grey_feather:     { a: '#6a6e78', b: '#b4b8c2' },
  pewter_mug_lid:   { a: '#6a6e72', b: '#a4a8ac', c: '#d0d4d8' },
  bottle_cap:       { a: '#a03a30', b: '#d0d0c8' },
  lost_button:      { a: '#3a5a8a', b: '#6a8aba', c: '#203050' },
  copper_coin:      { a: '#8a5020', b: '#c88040', c: '#e0a060' },
  small_key:        { a: '#c0a040' },
  glass_bead:       { a: '#3a8a6a', b: '#a0e0c0' },
  tin_ring:         { a: '#b0b4b8' },
  foil_scrap:       { a: '#a0a4a8', b: '#e0e4e8' },
};

function paintGrid(scene: Phaser.Scene, key: string, rows: string[], colors: Record<string, string>) {
  const tex = scene.textures.createCanvas(key, rows[0].length, rows.length)!;
  const ctx = tex.getContext();
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (colors[ch]) { ctx.fillStyle = colors[ch]; ctx.fillRect(x, y, 1, 1); }
  }));
  tex.refresh();
}

export function generateWorldSprites(scene: Phaser.Scene) {
  for (const id of Object.keys(ITEM_ART)) paintGrid(scene, `item-${id}`, ITEM_ART[id], ITEM_COLORS[id]);

  paintGrid(scene, 'cat', [
    '..............',
    '.a.a..........',
    '.aaa.........a',
    'abaab.......a.',
    '.aaaaaaaaaaa..',
    '..aaaaaaaaaa..',
    '..a.a....a.a..',
    '..a.a....a.a..',
  ], { a: '#2c2a2e', b: '#d8d070' });

  paintGrid(scene, 'car', [
    '.......aaaaaaa..........',
    '......abbbbbbba.........',
    '.....abbbabbbbba........',
    '.aaaaaaaaaaaaaaaaaaaaa..',
    'caaaaaaaaaaaaaaaaaaaaaad',
    'aaaaaaaaaaaaaaaaaaaaaaaa',
    '.aaddaaaaaaaaaaaaaddaaa.',
    '..dddd...........dddd...',
    '...dd.............dd....',
  ], { a: '#6a6670', b: '#a8b0b8', c: '#e8e0a0', d: '#202024' });

  paintGrid(scene, 'glint', ['..a..', '..a..', 'aaaaa', '..a..', '..a..'], { a: '#ffffff' });
}
