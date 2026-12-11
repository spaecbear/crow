import Phaser from 'phaser';
import type { Perch, PerchKind, Zone } from './crow';

export interface RegionObject { type: string; [k: string]: any }
export interface ItemSpawn { id: string; x: number; up: number }
export interface Region {
  id: string; name: string; width: number; height: number; groundY: number;
  dayTimer: boolean; dayLengthSec?: number; ground: 'grass' | 'street';
  exits: { left?: { to: string; spawn: string }; right?: { to: string; spawn: string } };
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

/** Builds a region's placeholder art and collision from its JSON layout. */
export function buildWorld(scene: Phaser.Scene, r: Region): BuiltWorld {
  const out: BuiltWorld = { perches: [], zones: [], catRoofs: [], carLane: false, nest: null, shelfAnchor: null, pillarTop: null, retired: null, animated: [] };
  const G = r.groundY;
  const add = scene.add;
  const perch = (x: number, y: number, w: number, kind: PerchKind) => { const p = { x, y, w, kind }; out.perches.push(p); return p; };

  drawParallax(scene, r);

  // Ground
  if (r.ground === 'street') {
    add.rectangle(r.width / 2, G + 6, r.width, 12, 0x464c5a).setDepth(10);
    for (let x = 10; x < r.width; x += 28) add.rectangle(x, G + 5, 12, 1, 0xd8c060).setDepth(11);
    add.rectangle(r.width / 2, G, r.width, 1, 0x7a8294).setDepth(11);
  } else {
    add.rectangle(r.width / 2, G + 6, r.width, 12, 0x4e7a3e).setDepth(10);
    for (let x = 3; x < r.width; x += 7) add.rectangle(x, G - 1, 1, 2 + (x % 3), 0x6a9a4a).setDepth(11);
  }
  perch(0, G, r.width, 'ground');

  const zone = (z: Zone) => {
    out.zones.push(z);
    const n = z.type === 'updraft' ? 10 : 8;
    for (let i = 0; i < n; i++) {
      const s = z.type === 'updraft'
        ? add.rectangle(z.x + Math.random() * z.w, z.y + Math.random() * z.h, 3, 3, 0xe6e6e6, 0.45)
        : add.rectangle(z.x + Math.random() * z.w, z.y + Math.random() * z.h, 10, 1, 0xffffff, 0.45);
      s.setDepth(40);
      out.animated.push(dt => {
        if (z.type === 'updraft') {
          s.y -= 40 * dt; s.x += Math.sin(s.y * 0.1) * 0.3;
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
        const trunkW = o.big ? 14 : 8;
        add.rectangle(o.x, G - o.h / 2, trunkW, o.h, 0x5e4230).setDepth(10);
        add.circle(o.x, G - o.h, o.big ? 40 : 22, 0x4a8a44).setDepth(9);
        if (o.big) { add.circle(o.x - 34, G - o.h + 30, 28, 0x3e7a3a).setDepth(9); add.circle(o.x + 32, G - o.h + 20, 30, 0x3e7a3a).setDepth(9); }
        for (const [dx, up, w] of o.branches as [number, number, number][]) {
          const bx = dx < 0 ? o.x - w : o.x;
          add.rectangle(bx + w / 2, G - up + 1.5, w, 3, 0x7a5a40).setDepth(11);
          perch(bx, G - up, w, 'branch');
        }
        break;
      }
      case 'poles': {
        add.rectangle(o.x1, G - o.h / 2, 4, o.h, 0x5a4636).setDepth(10);
        add.rectangle(o.x2, G - o.h / 2, 4, o.h, 0x5a4636).setDepth(10);
        for (const up of o.wires as number[]) {
          add.rectangle((o.x1 + o.x2) / 2, G - up + 0.5, o.x2 - o.x1, 1, 0x2e2a28).setDepth(11);
          perch(o.x1, G - up, o.x2 - o.x1, 'wire');
        }
        break;
      }
      case 'house': {
        const { x, w, h } = o;
        add.rectangle(x + w / 2, G - h / 2, w, h, o.timber ? 0xd2c4a4 : 0x8a96aa).setDepth(10);
        if (o.timber) {
          const g = add.graphics().setDepth(11);
          g.lineStyle(2, 0x5a3a28);
          for (let bx = x + 4; bx < x + w; bx += 26) g.lineBetween(bx, G - h, bx, G);
          g.lineBetween(x, G - h * 0.55, x + w, G - h * 0.55);
        }
        for (let wx = x + 12; wx < x + w - 10; wx += 22)
          for (let wy = G - h + 14; wy < G - 14; wy += 24)
            add.rectangle(wx, wy, 8, 10, 0x3c4a64).setDepth(11);
        if (o.label === 'tavern') {
          add.rectangle(x - 6, G - h * 0.5, 12, 8, 0xa8742c).setDepth(12);
          add.rectangle(x + w / 2, G - 12, 14, 24, 0x2a2624).setDepth(11); // doorway
        }
        add.rectangle(x + w / 2, G - h - 3, w + 8, 6, o.timber ? 0xa4483a : 0x485a7c).setDepth(11);
        const roof = perch(x - 4, G - h - 6, w + 8, 'roof');
        if (o.cat) out.catRoofs.push(roof);
        if (o.chimney) {
          const cx = x + w - 20;
          add.rectangle(cx, G - h - 14, 10, 16, 0x8e4a3a).setDepth(11);
          perch(cx - 5, G - h - 22, 10, 'roof');
          zone({ x: cx - 12, y: 20, w: 24, h: G - h - 46, type: 'updraft' });
        }
        break;
      }
      case 'lantern': {
        const y = G - o.up;
        add.rectangle(o.x, y, 2, 10, 0x3a3634).setDepth(11);
        add.rectangle(o.x + 6, y - 5, 14, 2, 0x3a3634).setDepth(11);
        add.rectangle(o.x + 12, y, 4, 6, 0xe0a840).setDepth(11);
        perch(o.x, y - 6, 14, 'branch');
        break;
      }
      case 'pillar': {
        const top = G - o.h;
        add.rectangle(o.x, G - o.h / 2, 14, o.h, 0xa4b2ca).setDepth(10);
        for (let y = top + 10; y < G; y += 18) add.rectangle(o.x, y, 14, 1, 0x7e8ca8).setDepth(11);
        add.rectangle(o.x, top - 2, 24, 4, 0x7e8ca8).setDepth(11);
        perch(o.x - 12, top - 4, 24, 'roof');
        out.pillarTop = { x: o.x, y: top - 4 };
        // The hum: faint rings that ripple out from the cap.
        const ring = add.circle(o.x, top, 4).setStrokeStyle(1, 0xffffff, 0.5).setFillStyle().setDepth(8);
        let t = 0;
        out.animated.push(dt => {
          t = (t + dt) % 3;
          const k = Math.min(1, t / 2);
          ring.setRadius(4 + k * 60).setAlpha((1 - k) * 0.6);
        });
        break;
      }
      case 'perch': {
        const y = G - o.up;
        if (o.post) add.rectangle(o.x + o.w / 2, y + o.up / 2, 4, o.up, 0x5e4230).setDepth(10);
        add.rectangle(o.x + o.w / 2, y + 1.5, o.w, 3, 0x7a5a40).setDepth(11);
        perch(o.x, y, o.w, o.kind ?? 'branch');
        break;
      }
      case 'nest': {
        const y = G - o.up;
        const g = add.graphics().setDepth(12);
        g.fillStyle(0x8a6a44).fillEllipse(o.x + o.w / 2, y + 3, o.w, 10);
        g.fillStyle(0x4a3a2c).fillEllipse(o.x + o.w / 2, y + 1, o.w - 8, 4);
        g.lineStyle(1, 0xb08a5a);
        for (let i = 0; i < 6; i++) g.lineBetween(o.x + 3 + i * 6, y + 6, o.x + 8 + i * 6, y);
        out.nest = perch(o.x, y, o.w, 'nest');
        // Treasure shelf: a hollow in the trunk under the nest.
        out.shelfAnchor = { x: o.x + o.w / 2, y: y + 40 };
        add.rectangle(o.x + o.w / 2, y + 40, 52, 26, 0x2e2824).setDepth(12);
        add.rectangle(o.x + o.w / 2, y + 41, 50, 1, 0x7a5a40).setDepth(13);
        add.rectangle(o.x + o.w / 2, y + 52, 50, 1, 0x7a5a40).setDepth(13);
        break;
      }
      case 'retiredBranch': {
        const y = G - o.up;
        add.rectangle(o.x + o.w / 2, y + 1.5, o.w, 3, 0x7a5a40).setDepth(11);
        out.retired = perch(o.x, y, o.w, 'branch');
        break;
      }
      case 'gust':
        zone({ x: o.x, y: G - o.up, w: o.w, h: o.h, type: 'gust', dir: o.dir });
        break;
      case 'sign':
        add.rectangle(o.x, G - o.up / 2, 2, o.up, 0x5e4230).setDepth(10);
        add.text(o.x, G - o.up - 2, o.text, { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: 4 })
          .setOrigin(1, 1).setDepth(11).setAlpha(0.7);
        break;
      case 'carLane':
        out.carLane = true;
        break;
    }
  }
  return out;
}

function drawParallax(scene: Phaser.Scene, r: Region) {
  const H = r.height, W = r.width;
  const far = scene.add.graphics().setScrollFactor(0.2, 0.3).setDepth(1);
  far.fillStyle(0x9ab0d0);
  for (let i = 0; i < W / 70; i++) far.fillTriangle(i * 90 - 40, H, i * 90 + 30, H - 140 - (i % 3) * 20, i * 90 + 100, H);
  const mid = scene.add.graphics().setScrollFactor(0.45, 0.6).setDepth(2);
  mid.fillStyle(r.ground === 'street' ? 0x8a9ab8 : 0x7aa070);
  if (r.ground === 'street') {
    for (let i = 0; i < W / 40; i++) {
      const x = i * 60, h = 70 + (i * 37 % 40);
      mid.fillRect(x, H - h, 44, 120);
      mid.fillTriangle(x - 4, H - h, x + 22, H - h - 16, x + 48, H - h);
    }
  } else {
    for (let i = 0; i < W / 40; i++) mid.fillCircle(i * 70, H - 30, 40 + (i * 17 % 20));
  }
  const near = scene.add.graphics().setScrollFactor(0.75, 0.85).setDepth(3);
  near.fillStyle(r.ground === 'street' ? 0x6e7e98 : 0x5a8a50);
  for (let i = 0; i < W / 35; i++) near.fillCircle(i * 45, H - 10, 20 + (i * 13 % 12));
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
