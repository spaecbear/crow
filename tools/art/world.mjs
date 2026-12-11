import { Img, rng, dither } from './lib.mjs';

const OUTL = '#1c1824';

export function walls() {
  // Plaster (timber houses): warm with soft speckle.
  const r = rng(1);
  const p = new Img(16, 16);
  p.rect(0, 0, 16, 16, '#d4c4a0');
  for (let i = 0; i < 18; i++) p.px(r() * 16, r() * 16, r() < 0.5 ? '#c2b08c' : '#e2d6b6');
  p.save('wall-plaster.png');

  // Stone (blue-grey blocks with mortar).
  const s = new Img(16, 16);
  s.rect(0, 0, 16, 16, '#4a5468');
  const r2 = rng(2);
  for (let row = 0; row < 4; row++) {
    const off = row % 2 ? 4 : 0;
    for (let col = -1; col < 3; col++) {
      const x = col * 8 + off, y = row * 4;
      const base = r2() < 0.5 ? '#6a7890' : '#76849c';
      s.rect(x, y, 7, 3, base);
      s.rect(x, y, 7, 1, '#8e9cb4');
      s.px(x + 6, y + 2, '#5a667e');
    }
  }
  s.save('wall-stone.png');

  const bv = new Img(3, 16); bv.rect(0, 0, 3, 16, '#4a2e22'); bv.rect(1, 0, 1, 16, '#6e4630');
  for (let y = 3; y < 16; y += 7) bv.px(1, y, '#4a2e22');
  bv.save('beam-v.png');
  const bh = new Img(16, 3); bh.rect(0, 0, 16, 3, '#4a2e22'); bh.rect(0, 1, 16, 1, '#6e4630');
  bh.save('beam-h.png');
}

export function windowsAndDoors() {
  const w = new Img(10, 13);
  w.grid(0, 0, [
    '.oooooooo.',
    'offffffffo',
    'ofgghfggfo',
    'ofghgfggfo',
    'ofgggfggfo',
    'ofgggfggfo',
    'offffffffo',
    'ofgggfghfo',
    'ofgggfhgfo',
    'ofgggfggfo',
    'offffffffo',
    'ssssssssss',
    '.oooooooo.',
  ], { o: '#2a1c18', f: '#4a2e22', g: '#2e3c60', h: '#7aa0d0', s: '#946038' });
  w.save('window.png');

  const d = new Img(12, 20);
  d.rect(0, 2, 12, 18, '#2a1c18');
  d.rect(1, 1, 10, 1, '#2a1c18'); d.rect(2, 0, 8, 1, '#2a1c18');
  d.rect(1, 2, 10, 18, '#6e4630');
  d.rect(2, 1, 8, 1, '#6e4630');
  for (const x of [3, 6, 9]) d.rect(x, 2, 1, 18, '#5a3a28');
  d.rect(1, 6, 10, 1, '#4a2e22'); d.rect(1, 14, 10, 1, '#4a2e22');
  d.px(9, 11, '#f4c860');
  d.save('door.png');

  // Tavern sign: a little mug.
  const t = new Img(14, 12);
  t.grid(0, 0, [
    '..o.......o...',
    '..o.......o...',
    'oooooooooooooo',
    'owwwwwwwwwwwwo',
    'owwwkkkkkwwwwo',
    'owwwkyyykkkwwo',
    'owwwkyyykwkwwo',
    'owwwkyyykkkwwo',
    'owwwkkkkkwwwwo',
    'owwwwwwwwwwwwo',
    'oooooooooooooo',
    '..............',
  ], { o: '#2a1c18', w: '#946038', k: '#4a5468', y: '#e8c868' });
  t.save('sign-tavern.png');

  const b = new Img(34, 11);
  b.rect(0, 0, 34, 11, '#2a1c18');
  b.rect(1, 1, 32, 9, '#946038');
  b.rect(1, 1, 32, 1, '#b07a48');
  b.rect(1, 9, 32, 1, '#6e4630');
  b.save('signboard.png');
}

function roofTile(name, dark, mid, light, edge) {
  const img = new Img(16, 8);
  img.rect(0, 0, 16, 8, mid);
  for (let row = 0; row < 2; row++) {
    const off = row ? 4 : 0;
    const y = row * 4;
    for (let x = -8; x < 16; x += 8) {
      img.rect(x + off, y, 7, 1, light);
      img.px(x + off + 7, y, edge); img.px(x + off + 7, y + 1, edge); img.px(x + off + 7, y + 2, edge);
      img.rect(x + off, y + 3, 8, 1, dark);
    }
  }
  img.save(name);
}

export function roofs() {
  roofTile('roof-red.png', '#6a2a26', '#9a3e32', '#c25a40', '#7a322c');
  roofTile('roof-slate.png', '#2e3850', '#3e4c6a', '#56688a', '#34405a');
  const c = new Img(10, 18);
  c.rect(0, 0, 10, 3, '#4a5468'); c.rect(0, 0, 10, 1, '#8e9cb4'); c.rect(0, 2, 10, 1, '#2e3850');
  c.rect(1, 3, 8, 15, '#8e4434');
  for (let row = 0; row < 5; row++) {
    const y = 3 + row * 3;
    c.rect(1, y + 2, 8, 1, '#5a2a22');
    c.px(row % 2 ? 3 : 6, y, '#5a2a22'); c.px(row % 2 ? 3 : 6, y + 1, '#5a2a22');
    c.px(2, y, '#ae5a44');
  }
  c.rect(0, 3, 1, 15, OUTL); c.rect(9, 3, 1, 15, OUTL);
  c.save('chimney.png');
}

export function trees() {
  // Bark (tiles in both directions).
  const r = rng(3);
  // Bark: wavy vertical ridges with dark furrows, a few knots and specks of moss.
  const bark = new Img(16, 32);
  bark.rect(0, 0, 16, 32, '#5a3c2a');
  for (const fx of [2, 7, 12]) for (let y = 0; y < 32; y++) {
    const x = fx + Math.round(Math.sin((y + fx * 3) * 0.4) * 1.2);
    bark.px((x + 16) % 16, y, '#3a261c');
    if (r() < 0.5) bark.px((x + 17) % 16, y, '#46301f');
    bark.px((x + 15) % 16, y, '#6e4a32');
  }
  for (let i = 0; i < 18; i++) bark.px(Math.floor(r() * 16), Math.floor(r() * 32), '#7a5236');
  // A knot.
  bark.rect(9, 18, 3, 4, '#3a261c'); bark.px(10, 19, '#24180f'); bark.px(10, 20, '#24180f'); bark.px(8, 19, '#7a5236');
  for (let i = 0; i < 6; i++) bark.px(Math.floor(r() * 4), 6 + Math.floor(r() * 6), '#4a6a34');
  bark.save('bark.png');

  // Root flare for the base of a trunk (drawn centered on the trunk).
  const roots = new Img(64, 16);
  for (let y = 0; y < 16; y++) {
    const half = 9 + Math.pow(y / 15, 2.2) * 22;
    for (let x = 0; x < 64; x++) {
      const dx = x + 0.5 - 32;
      if (Math.abs(dx) > half) continue;
      // Root fingers spreading at the bottom.
      if (y > 10 && Math.abs(dx) > 11 && (Math.floor(Math.abs(dx) / 4) % 2 === 1)) continue;
      let c = dx < -half + 3 ? '#7a5236' : dx > half - 3 ? '#3a261c' : '#5a3c2a';
      if ((x * 7 + y * 3) % 11 === 0) c = '#46301f';
      roots.px(x, y, c);
    }
  }
  roots.outline('#1c1824');
  roots.save('roots.png');

  // Branch strip (tiles horizontally) and a leafy twig for the tip.
  const br = new Img(16, 4);
  br.rect(0, 0, 16, 1, '#946038'); br.rect(0, 1, 16, 2, '#6e4630'); br.rect(0, 3, 16, 1, '#4a2e22');
  br.px(5, 1, '#5a3a28'); br.px(12, 2, '#5a3a28');
  br.save('branch.png');
  const tw = new Img(8, 8);
  tw.grid(0, 0, [
    '...cc...',
    '..cbbc..',
    '.cbaabc.',
    'cbaab...',
    '.b..bc..',
    '....c...',
    '........',
    '........',
  ], { a: '#74b04a', b: '#4a8c3e', c: '#2e6a36' });
  tw.save('twig.png');

  // Canopy blobs: clustered circles shaded from the top-left, dithered rims.
  const blob = (name, w, h, seed) => {
    const rr = rng(seed);
    const img = new Img(w, h);
    const circles = [];
    for (let i = 0; i < 7; i++) {
      const cr = Math.min(w, h) * (0.22 + rr() * 0.12);
      circles.push([cr + rr() * (w - 2 * cr), cr + rr() * (h - 2 * cr), cr]);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let inside = -1;
      for (const [cx, cy, cr] of circles) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / cr;
        if (d < 1) inside = Math.max(inside, 1 - d);
      }
      if (inside < 0) continue;
      const light = 1 - y / h + (1 - x / w) * 0.3 + inside * 0.4;
      let c = '#2e6a36';
      if (light > 1.05) c = dither(x, y, light - 1.05 > 0.15 ? 1 : 0.5) ? '#74b04a' : '#4a8c3e';
      else if (light > 0.75) c = '#4a8c3e';
      else if (light < 0.45) c = dither(x, y, 0.5) ? '#1e4a2c' : '#2e6a36';
      if (inside < 0.08) c = '#1e4a2c';
      img.px(x, y, c);
    }
    // A few bright leaf flecks.
    for (let i = 0; i < w * h / 60; i++) {
      const x = Math.floor(rr() * w), y = Math.floor(rr() * h * 0.6);
      if (img.opaque(x, y) && img.opaque(x, y + 1)) img.px(x, y, '#9ccc60');
    }
    img.save(name);
  };
  blob('leaves-a.png', 32, 26, 11);
  blob('leaves-b.png', 26, 22, 12);
  blob('leaves-big.png', 56, 44, 13);
  blob('leaves-c.png', 40, 30, 14);
  blob('leaves-wide.png', 72, 36, 15);
}

export function props() {
  const pole = new Img(4, 16);
  pole.rect(0, 0, 4, 16, '#5a4636'); pole.rect(1, 0, 1, 16, '#7a5c46'); pole.rect(3, 0, 1, 16, '#3e3026');
  pole.save('pole.png');
  const arm = new Img(14, 4);
  arm.rect(0, 0, 14, 3, '#5a4636'); arm.rect(0, 0, 14, 1, '#7a5c46');
  arm.px(1, 3, '#d8d8d0'); arm.px(12, 3, '#d8d8d0');
  arm.save('crossarm.png');

  const l = new Img(8, 11);
  l.grid(0, 0, [
    '...oo...',
    '..o..o..',
    '.oooooo.',
    '.oyyyyo.',
    '.oywwyo.',
    '.oywwyo.',
    '.oyyyyo.',
    '.oyyyyo.',
    '.oooooo.',
    '..oooo..',
    '...oo...',
  ], { o: '#3a2a20', y: '#e0a040', w: '#fff0b0' });
  l.save('lantern.png');

  // Humming pillar: pale fluted stone (blue so the Grey band restores it).
  const p = new Img(14, 16);
  const flute = ['#6a7890', '#8e9cb4', '#b4c0d4', '#b4c0d4', '#8e9cb4', '#6a7890', '#4a5468'];
  for (let x = 0; x < 14; x++) p.rect(x, 0, 1, 16, flute[x % 7]);
  p.rect(0, 0, 1, 16, '#4a5468'); p.rect(13, 0, 1, 16, '#3a4458');
  p.rect(0, 15, 14, 1, '#4a5468');
  p.save('pillar.png');
  const cap = new Img(26, 7);
  cap.rect(0, 0, 26, 7, '#4a5468'); cap.rect(1, 1, 24, 2, '#b4c0d4'); cap.rect(2, 3, 22, 2, '#8e9cb4'); cap.rect(4, 5, 18, 1, '#6a7890');
  cap.save('pillar-cap.png');
  const base = new Img(22, 6);
  base.rect(0, 0, 22, 6, '#4a5468'); base.rect(2, 1, 18, 2, '#8e9cb4'); base.rect(1, 3, 20, 2, '#6a7890');
  base.save('pillar-base.png');
  // A faint rune that glows on the pillar.
  const rune = new Img(6, 7);
  rune.grid(0, 0, ['..a...', '.a.a..', '..a...', 'aaaaa.', '..a...', '.a.a..', 'a...a.'], { a: '#d8e4f8' });
  rune.save('rune.png');

  // Nest: woven twigs.
  const r = rng(5);
  // Wide enough to hold one of every find (36, in three rows of 12).
  const NW = 100, NH = 20;
  const n = new Img(NW, NH);
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) {
    const dx = (x + 0.5 - NW / 2) / (NW / 2), dy = (y + 0.5 - 7) / 12;
    if (dx * dx + dy * dy > 1 || y < 3) continue;
    let c = (x + y * 3) % 5 < 2 ? '#946038' : '#6e4630';
    if (r() < 0.15) c = '#b07a48';
    if (y > 15) c = '#4a2e22';
    n.px(x, y, c);
  }
  n.rect(8, 3, NW - 16, 2, '#2a1c18');
  for (let i = 0; i < 30; i++) { const x = 3 + r() * (NW - 6); n.px(x, 2 + r() * 2, '#946038'); }
  n.outline(OUTL);
  n.save('nest.png');

  // Treasure hollow in the trunk: two little shelves.
  const h = new Img(56, 30);
  h.rect(0, 0, 56, 30, '#3e2a20');
  h.rect(2, 2, 52, 26, '#1c1824');
  h.rect(3, 3, 50, 24, '#2a2230');
  h.rect(3, 3, 50, 2, '#1c1824');
  for (const y of [14, 26]) { h.rect(3, y, 50, 2, '#946038'); h.rect(3, y + 1, 50, 1, '#6e4630'); }
  h.rect(0, 0, 56, 1, '#7a5236'); h.rect(0, 0, 1, 30, '#7a5236');
  h.save('hollow.png');

  const post = new Img(4, 16);
  post.rect(0, 0, 4, 16, '#5a3c2a'); post.rect(1, 0, 1, 16, '#7a5236'); post.rect(3, 0, 1, 16, '#3e2a20');
  post.save('post.png');
}

export function ground() {
  // Cobbled street with a curb on top (16 wide, tiles horizontally).
  const s = new Img(16, 16);
  s.rect(0, 0, 16, 16, '#3a3c48');
  s.rect(0, 0, 16, 1, '#a4a8b4'); s.rect(0, 1, 16, 2, '#8a8e9a'); s.rect(0, 3, 16, 1, '#5a5e6a');
  const r = rng(7);
  for (let row = 0; row < 3; row++) {
    const y = 5 + row * 4, off = row % 2 ? 3 : 0;
    for (let x = -6 + off; x < 16; x += 6) {
      const c = r() < 0.5 ? '#4c505e' : '#565a6a';
      s.rect(x + 1, y, 4, 3, c); s.rect(x + 1, y, 4, 1, '#646a7a');
    }
  }
  s.save('street.png');

  // Grass: tufts on top, earthy green below.
  const g = new Img(16, 16);
  g.rect(0, 4, 16, 12, '#46803a');
  const r2 = rng(8);
  for (let x = 0; x < 16; x++) {
    const hgt = 1 + Math.floor(r2() * 4);
    for (let y = 4 - hgt; y < 5; y++) g.px(x, y, y === 4 - hgt ? '#8cc45a' : '#62a046');
  }
  for (let i = 0; i < 30; i++) g.px(r2() * 16, 6 + r2() * 10, r2() < 0.6 ? '#2e5a2a' : '#5a9446');
  for (let y = 11; y < 16; y++) for (let x = 0; x < 16; x++) if (dither(x, y, (y - 10) / 6)) g.px(x, y, '#2e5a2a');
  g.save('grass.png');
}

export function backgrounds() {
  // Sky: greyscale gradient (tinted by time of day in game), dithered bands.
  const sky = new Img(320, 180);
  for (let y = 0; y < 180; y++) {
    const t = y / 179;
    const levels = [0xb0, 0xc4, 0xd8, 0xec, 0xff];
    const f = t * (levels.length - 1), i = Math.min(levels.length - 2, Math.floor(f));
    for (let x = 0; x < 320; x++) {
      const v = dither(x, y, f - i) ? levels[i + 1] : levels[i];
      sky.px(x, y, [v, v, v, 255]);
    }
  }
  sky.save('sky.png');

  // Far mountains (tile horizontally every 160 px).
  const far = new Img(160, 90);
  const peaks = x => 40 + 18 * Math.sin((x / 160) * Math.PI * 2) + 10 * Math.sin((x / 160) * Math.PI * 6 + 1) + 5 * Math.sin((x / 160) * Math.PI * 14);
  for (let x = 0; x < 160; x++) {
    const top = Math.round(peaks(x));
    for (let y = top; y < 90; y++) {
      let c = '#8a9cc0';
      if (y < top + 4 && dither(x, y, 0.6)) c = '#b4c4e0';
      if (y > 60 && dither(x, y, (y - 60) / 30)) c = '#9eb0d0';
      far.px(x, y, c);
    }
  }
  far.save('bg-far.png');

  // Town silhouettes (tile every 192 px).
  const town = new Img(192, 100);
  const r = rng(9);
  let x = 0;
  while (x < 192) {
    const w = 18 + Math.floor(r() * 16), h = 34 + Math.floor(r() * 34), top = 100 - h;
    const col = '#6e7e9c';
    town.rect(x, top, w, h, col);
    // Gable roof
    for (let i = 0; i <= w / 2; i++) town.rect(x + i, top - Math.floor(i * 0.6), w - 2 * i, 1, col);
    if (r() < 0.5) town.rect(x + w - 6, top - 12, 4, 10, col);
    for (let wy = top + 6; wy < 92; wy += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7) if (r() < 0.35) town.rect(wx, wy, 2, 3, '#a8b8d4');
    x += w + Math.floor(r() * 3);
  }
  // Spire
  town.rect(120, 20, 8, 80, '#6e7e9c');
  for (let i = 0; i < 6; i++) town.rect(120 + i * 0.7, 20 - i * 3, 8 - i * 1.4, 3, '#6e7e9c');
  town.save('bg-town.png');

  // Rolling hills for the home tree (tile every 160 px).
  const hills = new Img(160, 64);
  for (let xx = 0; xx < 160; xx++) {
    const top = Math.round(26 + 10 * Math.sin((xx / 160) * Math.PI * 2) + 5 * Math.sin((xx / 160) * Math.PI * 8));
    for (let y = top; y < 64; y++) hills.px(xx, y, y < top + 2 && dither(xx, y, 0.5) ? '#8ab878' : '#6a9a60');
  }
  const r3 = rng(10);
  for (let i = 0; i < 9; i++) {
    const tx = Math.floor(r3() * 156), ty = Math.round(26 + 10 * Math.sin((tx / 160) * Math.PI * 2) + 5 * Math.sin((tx / 160) * Math.PI * 8));
    hills.rect(tx, ty - 6, 4, 6, '#4a7a48'); hills.rect(tx + 1, ty - 8, 2, 2, '#4a7a48');
  }
  hills.save('bg-hills.png');

  // Near layer: bushes and a low wall (tile every 128 px).
  const near = (name, wall) => {
    const img = new Img(128, 40);
    const rr = rng(wall ? 21 : 22);
    if (wall) { img.rect(0, 28, 128, 12, '#5a6478'); for (let i = 0; i < 128; i += 8) img.rect(i, 28, 7, 1, '#76809a'); }
    for (let i = 0; i < 9; i++) {
      const cx = rr() * 128, cr = 7 + rr() * 7;
      for (let y = 0; y < 40; y++) for (let xx = -16; xx < 16; xx++) {
        const px = Math.round(cx + xx);
        if (Math.hypot(xx, y - (40 - cr * 0.6)) < cr) img.px((px + 128) % 128, y, y < 40 - cr * 0.6 - cr * 0.5 && dither(px, y, 0.5) ? '#5a8a50' : '#3e6a3a');
      }
    }
    img.save(name);
  };
  near('bg-near-town.png', true);
  near('bg-near-hills.png', false);
}

// ---------- House details ----------
export function houseDetails() {
  // Shutter (one side of a window).
  const sh = new Img(4, 12);
  sh.rect(0, 0, 4, 12, '#2a1c18');
  sh.rect(1, 1, 2, 10, '#5a7a5a');
  for (let y = 2; y < 11; y += 2) sh.rect(1, y, 2, 1, '#3e5a40');
  sh.save('shutter.png');

  // Window box with flowers (red, gold and violet petals wait for their bands).
  const wb = new Img(12, 6);
  wb.grid(0, 0, [
    '.r.g..v.r.g.',
    'rlgllvllrlgl',
    '.ll.ll.ll.l.',
    'oooooooooooo',
    'owwwwwwwwwwo',
    'oooooooooooo',
  ], { r: '#d04a4a', g: '#e8c040', v: '#9a6ad0', l: '#4a8c3e', o: '#2a1c18', w: '#946038' });
  wb.save('windowbox.png');

  // Eave bracket under roof overhangs.
  const br = new Img(4, 4);
  br.grid(0, 0, ['oooo', 'oww.', 'ow..', 'o...'], { o: '#2a1c18', w: '#6e4630' });
  br.save('bracket.png');

  // Balcony railing (tiles horizontally) with floor plank.
  const bal = new Img(16, 9);
  bal.rect(0, 0, 16, 2, '#6e4630'); bal.rect(0, 0, 16, 1, '#946038');
  for (let x = 1; x < 16; x += 4) bal.rect(x, 2, 1, 5, '#4a2e22');
  bal.rect(0, 7, 16, 2, '#4a2e22'); bal.rect(0, 7, 16, 1, '#6e4630');
  bal.save('balcony.png');

  // Dormer window that sits on a roof.
  const d = new Img(18, 16);
  d.grid(0, 0, [
    '........oo........',
    '......oorroo......',
    '....oorrrrrroo....',
    '..oorrrrrrrrrroo..',
    'oorrrrrrrrrrrrrroo',
    '.oooooooooooooooo.',
    '..owwwwwwwwwwwwo..',
    '..owoooooooooowo..',
    '..owogghgggggowo..',
    '..owoghggggggowo..',
    '..owoggggggggowo..',
    '..owoooooooooowo..',
    '..owwwwwwwwwwwwo..',
    '..oooooooooooooo..',
    '..................',
    '..................',
  ], { o: '#2a1c18', r: '#9a3e32', w: '#d4c4a0', g: '#2e3c60', h: '#7aa0d0' });
  d.save('dormer.png');

  // Striped awning (tiles horizontally); red and cream.
  const aw = new Img(16, 7);
  for (let x = 0; x < 16; x++) {
    const c = Math.floor(x / 4) % 2 ? '#e8dcbc' : '#b04034';
    aw.rect(x, 0, 1, 5, c);
    if (x % 4 === 1 || x % 4 === 2) aw.px(x, 5, c);
  }
  aw.rect(0, 0, 16, 1, '#6a2a26');
  aw.save('awning.png');

  // Stone ledge (cornice) and corner quoin.
  const ledge = new Img(16, 4);
  ledge.rect(0, 0, 16, 4, '#4a5468'); ledge.rect(0, 0, 16, 1, '#b4c0d4'); ledge.rect(0, 1, 16, 2, '#8e9cb4');
  ledge.save('ledge.png');
  const q = new Img(6, 8);
  q.rect(0, 0, 6, 8, '#4a5468'); q.rect(0, 0, 6, 3, '#a4b2ca'); q.rect(0, 4, 4, 3, '#8e9cb4');
  q.save('quoin.png');
}
