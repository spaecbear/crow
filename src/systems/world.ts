import Phaser from 'phaser';
import type { Perch, PerchKind, Zone } from './crow';
import { GAME_H, GAME_W } from '../config';
import { txt } from './text';

export interface Exit { to: string; spawn: string; requires?: string; blocked?: string }
export interface RegionObject { type: string; [k: string]: any }
export interface ItemSpawn { id: string; x: number; up: number }
export interface Region {
  id: string; name: string; width: number; height: number; groundY: number;
  dayTimer: boolean; dayLengthSec?: number; pointsToReveal?: number;
  hazards?: { type: string; [k: string]: any }[]; ground: 'grass' | 'street';
  exits: { left?: Exit; right?: Exit };
  spawns: Record<string, [number, number]>;
  objects: RegionObject[];
  items: ItemSpawn[];
}

export interface BuiltWorld {
  perches: Perch[];
  zones: Zone[];
  catRoofs: Perch[];
  carLane: boolean;
  nest: Perch | null;
  shelfAnchor: { x: number; y: number } | null;
  pillarTop: { x: number; y: number } | null;
  retired: Perch | null;
  animated: ((dt: number) => void)[];
}

/** Builds a region's pixel art and collision from its JSON layout. */
export function buildWorld(scene: Phaser.Scene, r: Region): BuiltWorld {
  const out: BuiltWorld = { perches: [], zones: [], catRoofs: [], carLane: false, nest: null, shelfAnchor: null, pillarTop: null, retired: null, animated: [] };
  const G = r.groundY;
  const add = scene.add;
  const perch = (x: number, y: number, w: number, kind: PerchKind) => { const p = { x, y, w, kind }; out.perches.push(p); return p; };
  const tile = (x: number, y: number, w: number, h: number, key: string, depth: number) =>
    add.tileSprite(Math.round(x), Math.round(y), Math.round(w), Math.round(h), key).setOrigin(0).setDepth(depth);
  const img = (x: number, y: number, key: string, depth: number, ox = 0.5, oy = 0.5) =>
    add.image(Math.round(x), Math.round(y), key).setOrigin(ox, oy).setDepth(depth);
  const line = (x: number, y: number, w: number, h: number, c: number, depth: number) => add.rectangle(x, y, w, h, c).setOrigin(0).setDepth(depth);
  const OUT = 0x1c1824;

  out.animated.push(...drawParallax(scene, r));

  // Ground
  if (r.ground === 'street') tile(0, G, r.width, r.height - G, 'street', 10);
  else tile(0, G - 4, r.width, r.height - G + 4, 'grass', 10);
  perch(0, G, r.width, 'ground');

  /**
   * A drawn branch: thick where it leaves the trunk, tapering to a leafy tip, with a
   * slight droop, knots and a side twig. The top edge stays on the perch line so the
   * crow still lands on it. tipLeft: trunk on the right; null: a free perch (no tip leaves).
   */
  const branch = (bx: number, y: number, w: number, tipLeft: boolean | null) => {
    const key = `br-${w}-${tipLeft}-${Math.round(bx) % 7}`;
    const TIP = tipLeft === null ? 2 : 9, H = 14, TOP = 5;
    if (!scene.textures.exists(key)) {
      const cw = w + TIP + 2, tex = scene.textures.createCanvas(key, cw, H)!, ctx = tex.getContext();
      const px = (x: number, yy: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(x, yy, 1, 1); };
      let seed = w * 13 + Math.round(bx); const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      const at = (d: number) => tipLeft ? cw - 1 - d : d; // d = distance from the trunk end
      const len = w + (tipLeft === null ? 0 : 3);
      const twigAt = Math.round(len * (0.45 + rnd() * 0.2));
      for (let d = 0; d < len; d++) {
        const k = d / len;
        const th = tipLeft === null ? 3 : Math.max(2, Math.round(4.6 - 2.6 * k));
        const sag = tipLeft === null ? 0 : Math.round(Math.sin(k * Math.PI * 0.8) * 1.2);
        const x = at(d), y0 = TOP + sag;
        px(x, y0 - 1, '#1c1824');
        for (let j = 0; j < th; j++) px(x, y0 + j, j === 0 ? '#946038' : j === th - 1 ? '#4a2e22' : '#6e4630');
        px(x, y0 + th, '#1c1824');
        if (rnd() < 0.08 && th > 2) px(x, y0 + 1, '#4a2e22'); // knot
        if (d === twigAt && tipLeft !== null) {
          // A small side twig angling up and out.
          for (let i = 1; i <= 3; i++) px(at(d + i), y0 - i, '#6e4630');
          px(at(d + 3), y0 - 4, '#4a8c3e'); px(at(d + 4), y0 - 4, '#74b04a'); px(at(d + 3), y0 - 5, '#2e6a36');
        }
      }
      if (tipLeft === null) { px(at(0), TOP, '#1c1824'); px(at(len - 1), TOP, '#1c1824'); }
      else {
        // A leaf cluster grown onto the tip.
        const tx = at(len - 1), ty = TOP + 1;
        const leaves = ['..c.cc..', '.cbcbbc.', 'cbaabbac', 'cbaaabc.', '.cbbbc..', '..cc....'];
        const pal: Record<string, string> = { a: '#74b04a', b: '#4a8c3e', c: '#2e6a36' };
        leaves.forEach((row, j) => [...row].forEach((ch, i) => {
          if (pal[ch]) px(tipLeft ? tx - 7 + i : tx - 1 + (7 - i), ty - 3 + j, pal[ch]);
        }));
      }
      tex.refresh();
    }
    const left = tipLeft ? bx - TIP - 2 : bx;
    add.image(left, y - TOP, key).setOrigin(0).setDepth(11);
  };

  const zone = (z: Zone) => {
    out.zones.push(z);
    const n = z.type === 'updraft' ? 10 : 8;
    for (let i = 0; i < n; i++) {
      const s = add.image(z.x + Math.random() * z.w, z.y + Math.random() * z.h, z.type === 'updraft' ? 'smoke' : 'gust').setDepth(40);
      if (z.type === 'gust' && (z.dir ?? 1) < 0) s.setFlipX(true);
      out.animated.push(dt => {
        if (z.type === 'updraft') {
          s.y -= 40 * dt; s.x += Math.sin(s.y * 0.1) * 0.3;
          s.setAlpha(Math.min(1, (s.y - z.y) / 40));
          if (s.y < z.y) { s.y = z.y + z.h; s.x = z.x + Math.random() * z.w; }
        } else {
          s.x += (z.dir ?? 1) * 90 * dt;
          if (s.x < z.x) s.x = z.x + z.w;
          if (s.x > z.x + z.w) s.x = z.x;
        }
      });
    }
  };

  for (const o of r.objects) {
    switch (o.type) {
      case 'tree': {
        const tw = o.big ? 18 : 8;
        tile(o.x - tw / 2, G - o.h, tw, o.h, 'bark', 10);
        // Round the trunk: light down the left side, shade down the right.
        line(o.x - tw / 2, G - o.h, 1, o.h, 0x8a5e3e, 10).setAlpha(0.7);
        line(o.x + tw / 2 - 2, G - o.h, 2, o.h, 0x2a1c14, 10).setAlpha(0.45);
        line(o.x - tw / 2 - 1, G - o.h, 1, o.h, OUT, 10);
        line(o.x + tw / 2, G - o.h, 1, o.h, OUT, 10);
        if (o.big) img(o.x, G + 1, 'roots', 10, 0.5, 1);
        else img(o.x, G + 1, 'roots', 10, 0.5, 1).setScale(0.5);
        // Leaves sway a pixel or so, each cluster on its own beat.
        const sway = (im: Phaser.GameObjects.Image, amp = 1) => {
          const x0 = im.x; let t = Math.random() * 6;
          out.animated.push(dt => { t += dt; im.x = Math.round(x0 + Math.sin(t * 0.9) * amp); });
          return im;
        };
        for (const [dx, up, w] of o.branches as [number, number, number][]) {
          const bx = dx < 0 ? o.x - w : o.x;
          branch(bx, G - up, w, dx < 0);
          perch(bx, G - up, w, 'branch');
        }
        // Every leaf cluster is anchored: on the crown of the trunk, or on the tip of an
        // upper branch, so nothing hangs in the air.
        const top = G - o.h;
        const tint = 0x8a9a8a;
        if (o.big) {
          sway(img(o.x, top + 16, 'leaves-wide', 8).setTint(tint), 0.6);
          sway(img(o.x - 18, top + 34, 'leaves-c', 8).setTint(tint), 0.6);
          sway(img(o.x + 18, top + 30, 'leaves-c', 8).setTint(tint).setFlipX(true), 0.6);
        } else sway(img(o.x, top + 8, 'leaves-c', 8).setTint(tint), 0.5);
        let n = 0;
        for (const [dx, up, w] of o.branches as [number, number, number][]) {
          if (up < o.h * (o.big ? 0.55 : 0.5)) continue;
          const tipX = dx < 0 ? o.x - w + 6 : o.x + w - 6;
          const key = n++ % 2 ? 'leaves-a' : 'leaves-b';
          sway(img(tipX, G - up - 8, key, 9).setFlipX(dx > 0));
        }
        sway(img(o.x + 1, top + (o.big ? 2 : 0), o.big ? 'leaves-big' : 'leaves-a', 9));
        break;
      }
      case 'poles': {
        for (const px of [o.x1, o.x2]) {
          tile(px - 2, G - o.h, 4, o.h, 'pole', 10);
          img(px, G - o.h + 3, 'crossarm', 11, 0.5, 0);
        }
        for (const up of o.wires as number[]) {
          line(o.x1, G - up, o.x2 - o.x1, 1, 0x2a2430, 11);
          perch(o.x1, G - up, o.x2 - o.x1, 'wire');
        }
        break;
      }
      case 'house': {
        const { x, w, h } = o;
        const midY = Math.round(G - h * 0.55);
        if (o.timber) {
          // Jettied: the upper floor overhangs the street a little.
          const jet = h >= 100 ? 3 : 0;
          tile(x - jet, G - h, w + jet * 2, midY - (G - h), 'wall-plaster', 10);
          tile(x, midY, w, G - midY, 'wall-plaster', 10);
          line(x - jet - 1, G - h, 1, midY - (G - h), OUT, 10);
          line(x + w + jet, G - h, 1, midY - (G - h), OUT, 10);
          line(x - 1, midY, 1, G - midY, OUT, 10);
          line(x + w, midY, 1, G - midY, OUT, 10);
          for (let bx = x; bx <= x + w - 3; bx += 26) tile(bx, G - h, 3, h, 'beam-v', 11);
          tile(x + w - 3, G - h, 3, h, 'beam-v', 11);
          tile(x - jet, midY, w + jet * 2, 3, 'beam-h', 11);
          tile(x - jet, G - h + 2, w + jet * 2, 3, 'beam-h', 11);
          if (jet) {
            line(x, midY + 3, w, 2, 0x000000, 11).setAlpha(0.25); // shadow under the jetty
            img(x + 2, midY + 3, 'bracket', 11, 0, 0);
            img(x + w - 2, midY + 3, 'bracket', 11, 1, 0).setFlipX(true);
          }
        } else {
          tile(x, G - h, w, h, 'wall-stone', 10);
          line(x - 1, G - h, 1, h, OUT, 10);
          line(x + w, G - h, 1, h, OUT, 10);
          tile(x - 2, Math.round(G - h * 0.5), w + 4, 4, 'ledge', 11);
          for (let qy = G - h + 4, i = 0; qy < G - 8; qy += 9, i++) {
            img(x + (i % 2 ? 0 : 1), qy, 'quoin', 11, 0, 0);
            img(x + w - (i % 2 ? 0 : 1), qy, 'quoin', 11, 1, 0).setFlipX(true);
          }
        }
        const door = o.label === 'tavern' || w >= 100;
        const doorX = x + w / 2;
        let wi = 0;
        for (let wx = x + 14; wx < x + w - 10; wx += 22)
          for (let wy = G - h + 16; wy < G - 18; wy += 26) {
            if (door && Math.abs(wx - doorX) < 12 && wy > G - 34) continue;
            if (Math.abs(wy - midY) < 8 || Math.abs(wy - (G - h * 0.5)) < 8) continue;
            img(wx, wy, 'window', 12);
            if (o.timber) {
              img(wx - 7, wy - 1, 'shutter', 12);
              img(wx + 7, wy - 1, 'shutter', 12).setFlipX(true);
            }
            if ((wi++ + Math.floor(x / 10)) % 3 === 0) img(wx, wy + 6, 'windowbox', 13, 0.5, 0);
          }
        if (door) img(doorX, G, 'door', 12, 0.5, 1);
        if (o.label === 'tavern') {
          tile(doorX - 14, G - 27, 28, 7, 'awning', 13);
          tile(x - 10, Math.round(G - h * 0.5) - 3, 12, 2, 'beam-h', 12);
          img(x - 10, Math.round(G - h * 0.5) - 1, 'sign-tavern', 12, 0.5, 0);
        }
        // Roof with overhanging eaves on little brackets.
        tile(x - 4, G - h - 6, w + 8, 8, o.timber ? 'roof-red' : 'roof-slate', 13);
        line(x - 4, G - h + 2, w + 8, 1, OUT, 13);
        for (let bx = x; bx < x + w - 2; bx += 16) img(bx, G - h + 3, 'bracket', 13, 0, 0);
        const roof = perch(x - 4, G - h - 6, w + 8, 'roof');
        if (o.cat) out.catRoofs.push(roof);
        for (const dx of (o.dormers ?? []) as number[]) {
          const top = G - h - 6 - 13;
          img(x + dx, top, 'dormer', 12, 0.5, 0);
          perch(x + dx - 5, top + 2, 10, 'roof');
        }
        if (o.balcony) {
          const by = G - o.balcony.up, bx = x + o.balcony.dx, bw = o.balcony.w;
          tile(bx, by, bw, 9, 'balcony', 13);
          line(bx - 1, by, 1, 9, OUT, 13); line(bx + bw, by, 1, 9, OUT, 13);
          img(bx + 2, by + 9, 'bracket', 13, 0, 0);
          img(bx + bw - 2, by + 9, 'bracket', 13, 1, 0).setFlipX(true);
          perch(bx, by, bw, 'branch');
        }
        if (o.chimney) {
          const cx = x + w - 20;
          img(cx, G - h - 22, 'chimney', 12, 0.5, 0);
          perch(cx - 5, G - h - 22, 10, 'roof');
          zone({ x: cx - 12, y: 20, w: 24, h: G - h - 46, type: 'updraft' });
        }
        break;
      }
      case 'lantern': {
        const y = G - o.up;
        // An iron lamp post from the street up to the arm, with a base and a cap.
        line(o.x - 1, y - 8, 4, G - y + 8, 0x1c1824, 11);
        line(o.x, y - 8, 2, G - y + 8, 0x3a3a46, 11);
        line(o.x, y - 8, 1, G - y + 8, 0x5a5a6a, 11);
        line(o.x - 3, G - 6, 8, 6, 0x1c1824, 11);
        line(o.x - 2, G - 5, 6, 5, 0x3a3a46, 11);
        line(o.x - 2, y - 10, 6, 3, 0x1c1824, 11);
        // A curl of bracing under the arm.
        line(o.x + 2, y - 2, 1, 1, 0x1c1824, 11); line(o.x + 3, y - 3, 1, 1, 0x1c1824, 11); line(o.x + 4, y - 4, 1, 1, 0x1c1824, 11);
        tile(o.x, y - 6, 14, 3, 'beam-h', 11);
        const l = img(o.x + 12, y - 3, 'lantern', 12, 0.5, 0);
        let t = Math.random() * 6;
        out.animated.push(dt => { t += dt; l.rotation = Math.sin(t * 1.3) * 0.06; });
        perch(o.x, y - 6, 14, 'branch');
        break;
      }
      case 'pillar': {
        const top = G - o.h;
        img(o.x, G, 'pillar-base', 10, 0.5, 1);
        tile(o.x - 7, top + 3, 14, o.h - 9, 'pillar', 10);
        img(o.x, top - 4, 'pillar-cap', 11, 0.5, 0);
        perch(o.x - 12, top - 4, 24, 'roof');
        out.pillarTop = { x: o.x, y: top - 4 };
        const runes = [0.25, 0.5, 0.75].map(k => img(o.x, top + o.h * k, 'rune', 11).setAlpha(0));
        // The hum: faint rings ripple out from the cap and the runes glow with them.
        const ring = add.circle(o.x, top, 4).setStrokeStyle(1, 0xd8e4f8, 0.5).setFillStyle().setDepth(8);
        let t = 0;
        out.animated.push(dt => {
          t = (t + dt) % 3;
          const k = Math.min(1, t / 2);
          ring.setRadius(4 + k * 60).setAlpha((1 - k) * 0.6);
          runes.forEach((r, i) => r.setAlpha(Math.max(0, Math.sin((t / 3) * Math.PI * 2 - i * 0.6)) * 0.7));
        });
        break;
      }
      case 'perch': {
        const y = G - o.up;
        if (o.post) tile(o.x + o.w / 2 - 2, y + 2, 4, o.up - 2, 'post', 10);
        branch(o.x, y, o.w, o.post ? null : o.x % 2 === 0);
        perch(o.x, y, o.w, o.kind ?? 'branch');
        break;
      }
      case 'nest': {
        const y = G - o.up;
        img(o.x + o.w / 2, y - 3, 'nest', 12, 0.5, 0);
        out.nest = perch(o.x, y, o.w, 'nest');
        // Finds are piled in the nest itself.
        out.shelfAnchor = { x: o.x + o.w / 2, y };
        break;
      }
      case 'retiredBranch': {
        const y = G - o.up;
        branch(o.x, y, o.w, true);
        out.retired = perch(o.x, y, o.w, 'branch');
        break;
      }
      case 'gust':
        zone({ x: o.x, y: G - o.up, w: o.w, h: o.h, type: 'gust', dir: o.dir });
        break;
      case 'sign':
        tile(o.x - 2, G - o.up, 4, o.up, 'post', 10);
        img(o.x - 14, G - o.up - 4, 'signboard', 11);
        txt(scene, o.x - 14, G - o.up - 4, o.text, { color: '#2a1c18' }).setOrigin(0.5).setDepth(12);
        break;
      case 'carLane':
        out.carLane = true;
        break;
    }
  }
  return out;
}

/** Three scrolling layers behind the world (tile sprites fixed to the camera). */
function drawParallax(scene: Phaser.Scene, r: Region) {
  const cam = scene.cameras.main;
  const H = r.height;
  const town = r.ground === 'street';
  const layers: [string, number, number, number][] = town
    ? [['bg-far', 0.12, 0.15, -40], ['bg-town', 0.3, 0.35, -6], ['bg-near-town', 0.55, 0.6, 0]]
    : [['bg-far', 0.12, 0.15, -40], ['bg-hills', 0.3, 0.35, -10], ['bg-near-hills', 0.55, 0.6, 0]];
  return layers.map(([key, fx, fy, lift], i) => {
    const th = scene.textures.get(key).getSourceImage().height;
    const ts = scene.add.tileSprite(0, 0, GAME_W, th, key).setOrigin(0).setScrollFactor(0).setDepth(1 + i);
    return () => {
      ts.tilePositionX = Math.round(cam.scrollX * fx);
      ts.y = Math.round(GAME_H - th + lift + (H - GAME_H - cam.scrollY) * fy);
    };
  });
}

/** Highest perch at or below (x, y) that covers x. */
export function perchBelow(perches: Perch[], x: number, y: number): Perch | null {
  let best: Perch | null = null;
  for (const p of perches) {
    if (x < p.x || x > p.x + p.w || p.y < y - 1) continue;
    if (!best || p.y < best.y) best = p;
  }
  return best;
}
