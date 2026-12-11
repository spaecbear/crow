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
      if (ch === '#') set(x, y, '#1a1a22');
      if (ch === '>') set(x, y, '#3a3a40'); // beak
    }));
  });
  makeSheet(scene, 'crow-eyes', (f, set) => set(EYE[f][0], EYE[f][1], '#ffffff'));
  makeSheet(scene, 'crow-tips', (f, set) => TIPS[f].forEach(([x, y]) => set(x, y, '#ffffff')));
  makeSheet(scene, 'crow-sheen', (f, set) => SHEEN[f].forEach(([x, y]) => set(x, y, '#ffffff')));

  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff).fillRect(0, 0, 1, 1);
  g.generateTexture('px', 1, 1);
  g.destroy();
}
