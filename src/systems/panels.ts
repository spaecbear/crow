import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import itemsData from '../data/items.json';
import { makeCrowView } from './crow';
import { CrowData, hatchling, LineageEntry, lookFor, MUTATION_TEXT } from './lineage';

const FONT = { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: 4 };
const itemName = (id: string | null) => (id ? (itemsData as { id: string; name: string }[]).find(i => i.id === id)?.name ?? id : 'nothing yet');
type Ev = Phaser.Types.Input.EventData;

function frame(scene: Phaser.Scene, w: number, h: number, onOutside?: () => void) {
  const dim = scene.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.6).setOrigin(0).setInteractive();
  dim.on('pointerdown', (_p: unknown, _x: number, _y: number, ev: Ev) => { ev.stopPropagation(); onOutside?.(); });
  const panel = scene.add.rectangle(GAME_W / 2, GAME_H / 2, w, h, 0x2a2826, 0.97).setStrokeStyle(1, 0x8a847c).setInteractive();
  panel.on('pointerdown', (_p: unknown, _x: number, _y: number, ev: Ev) => ev.stopPropagation());
  return [dim, panel];
}

/** Pick one of three hatchlings. The scene forwards left/right/confirm input. */
export class ClutchPanel {
  readonly root: Phaser.GameObjects.Container;
  private sel = 0;
  private frames: Phaser.GameObjects.Rectangle[] = [];
  private info: Phaser.GameObjects.Text;
  private name: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, parentName: string, private eggs: CrowData[], private onChoose: (c: CrowData) => void) {
    const touch = scene.sys.game.device.input.touch;
    const c = scene.add.container(0, 0).setDepth(990);
    c.add(frame(scene, 260, 156));
    c.add(scene.add.text(GAME_W / 2, 18, `${parentName} has laid a clutch.`, FONT).setOrigin(0.5, 0));
    c.add(scene.add.text(GAME_W / 2, 29, 'Choose who flies next.', { ...FONT, color: '#a8a49c' }).setOrigin(0.5, 0));
    eggs.forEach((e, i) => {
      const x = GAME_W / 2 - 70 + i * 70, y = 70;
      const f = scene.add.rectangle(x, y, 50, 46, 0x000000, 0.35).setStrokeStyle(1, 0x6a6460).setInteractive();
      f.on('pointerdown', (_p: unknown, _x: number, _y: number, ev: Ev) => {
        ev.stopPropagation();
        if (this.sel === i) this.confirm(); else { this.sel = i; this.refresh(); }
      });
      const shell = scene.add.ellipse(x, y + 14, 20, 12, 0xe8e2d4);
      const crack = scene.add.rectangle(x, y + 10, 20, 2, 0x2a2826);
      const v = makeCrowView(scene, lookFor(e)).container.setPosition(x, y + 12).setScale(2);
      c.add([f, shell, crack, v]);
      this.frames.push(f);
    });
    this.name = scene.add.text(GAME_W / 2, 100, '', FONT).setOrigin(0.5, 0);
    this.info = scene.add.text(GAME_W / 2, 112, '', { ...FONT, color: '#c8c4bc', align: 'center', lineSpacing: 2 }).setOrigin(0.5, 0);
    c.add([this.name, this.info]);
    c.add(scene.add.text(GAME_W / 2, GAME_H - 22, touch ? 'tap twice to choose' : 'A/D look   E or Space choose', { ...FONT, color: '#8a847c' }).setOrigin(0.5, 0));
    c.setScrollFactor(0, 0, true);
    this.root = c;
    this.refresh();
  }

  private refresh() {
    this.frames.forEach((f, i) => f.setStrokeStyle(1, i === this.sel ? 0xffffff : 0x6a6460));
    const e = this.eggs[this.sel], h = hatchling(e.type);
    this.name.setText(`${e.name}, ${h.name}`);
    const look = e.mutation ? `${h.look}. ${MUTATION_TEXT[e.mutation]}.` : `${h.look}.`;
    this.info.setText(`${look}\n${h.ability}. Lives ${h.lifespan} seasons.`);
  }

  left() { this.sel = (this.sel + 2) % 3; this.refresh(); }
  right() { this.sel = (this.sel + 1) % 3; this.refresh(); }
  confirm() { this.root.destroy(); this.onChoose(this.eggs[this.sel]); }
}

/** Every crow you have raised: name, kind and best find. */
export class LineagePanel {
  readonly root: Phaser.GameObjects.Container;
  constructor(scene: Phaser.Scene, lineage: LineageEntry[], current: CrowData, currentBest: string | null, private onClose: () => void) {
    const c = scene.add.container(0, 0).setDepth(985);
    c.add(frame(scene, 270, 156, () => this.close()));
    c.add(scene.add.text(GAME_W / 2, 18, 'Lineage', FONT).setOrigin(0.5, 0));
    const rows = [...lineage, { ...current, bestFind: currentBest, now: true } as LineageEntry & { now?: boolean }];
    const shown = rows.slice(-8);
    if (rows.length > shown.length) c.add(scene.add.text(GAME_W / 2, 30, `and ${rows.length - shown.length} before`, { ...FONT, color: '#8a847c' }).setOrigin(0.5, 0));
    shown.forEach((r, i) => {
      const y = 48 + i * 14;
      const v = makeCrowView(scene, lookFor(r)).container.setPosition(GAME_W / 2 - 118, y + 6);
      const now = (r as { now?: boolean }).now;
      const t = scene.add.text(GAME_W / 2 - 108, y - 4,
        `${String(r.gen).padStart(2)}  ${r.name.padEnd(8)} ${hatchling(r.type).name.padEnd(14)} ${itemName(r.bestFind)}`,
        { ...FONT, color: now ? '#ffffff' : '#c8c4bc' });
      c.add([v, t]);
      if (now) c.add(scene.add.text(GAME_W / 2 + 126, y - 4, 'now', { ...FONT, color: '#8a847c' }).setOrigin(1, 0));
    });
    c.add(scene.add.text(GAME_W / 2, GAME_H - 22, scene.sys.game.device.input.touch ? 'tap outside to close' : 'L close', { ...FONT, color: '#8a847c' }).setOrigin(0.5, 0));
    c.setScrollFactor(0, 0, true);
    this.root = c;
  }
  close() { this.root.destroy(); this.onClose(); }
}
