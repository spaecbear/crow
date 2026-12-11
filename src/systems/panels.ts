import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import itemsData from '../data/items.json';
import { makeCrowView } from './crow';
import { txt } from './text';
import { CrowData, hatchling, LineageEntry, lookFor, MUTATION_TEXT } from './lineage';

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
  private info: Phaser.GameObjects.BitmapText;
  private name: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene, parentName: string, private eggs: CrowData[], private onChoose: (c: CrowData) => void) {
    const touch = scene.sys.game.device.input.touch;
    const c = scene.add.container(0, 0).setDepth(990);
    c.add(frame(scene, 296, 164));
    c.add(txt(scene, GAME_W / 2, 14, `${parentName} has laid a clutch.`).setOrigin(0.5, 0));
    c.add(txt(scene, GAME_W / 2, 26, 'Choose who flies next.', { color: '#a8a49c' }).setOrigin(0.5, 0));
    eggs.forEach((e, i) => {
      const x = GAME_W / 2 - 70 + i * 70, y = 62;
      const f = scene.add.rectangle(x, y, 50, 40, 0x000000, 0.35).setStrokeStyle(1, 0x6a6460).setInteractive();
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
    this.name = txt(scene, GAME_W / 2, 90, '').setOrigin(0.5, 0);
    this.info = txt(scene, GAME_W / 2, 103, '', { color: '#c8c4bc', center: true, maxWidth: 284 }).setOrigin(0.5, 0);
    c.add([this.name, this.info]);
    c.add(txt(scene, GAME_W / 2, GAME_H - 20, touch ? 'tap twice to choose' : 'A/D look   E choose', { color: '#8a847c' }).setOrigin(0.5, 0));
    c.setScrollFactor(0, 0, true);
    this.root = c;
    this.refresh();
  }

  private refresh() {
    this.frames.forEach((f, i) => f.setStrokeStyle(1, i === this.sel ? 0xffffff : 0x6a6460));
    const e = this.eggs[this.sel], h = hatchling(e.type);
    this.name.setText(`${e.name}, ${h.name}`);
    const look = e.mutation ? `${h.look}. ${MUTATION_TEXT[e.mutation]}.` : `${h.look}.`;
    this.info.setText(`${look}\n${h.ability}.\nLives ${h.lifespan} seasons, ${h.dayLength}s days.`);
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
    c.add(frame(scene, 308, 156, () => this.close()));
    c.add(txt(scene, GAME_W / 2, 18, 'Lineage').setOrigin(0.5, 0));
    const rows = [...lineage, { ...current, bestFind: currentBest, now: true } as LineageEntry & { now?: boolean }];
    const shown = rows.slice(-8);
    if (rows.length > shown.length) c.add(txt(scene, GAME_W / 2, 30, `and ${rows.length - shown.length} before`, { color: '#8a847c' }).setOrigin(0.5, 0));
    shown.forEach((r, i) => {
      const y = 48 + i * 14;
      const v = makeCrowView(scene, lookFor(r)).container.setPosition(16, y + 6);
      const now = (r as { now?: boolean }).now;
      const t = txt(scene, 32, y - 4,
        `${String(r.gen).padStart(2)} ${r.name.padEnd(8)} ${hatchling(r.type).name.padEnd(13)} ${itemName(r.bestFind)}`,
        { color: now ? '#ffffff' : '#c8c4bc' });
      c.add([v, t]);
      if (now) c.add(txt(scene, 31, y - 4, '>').setOrigin(1, 0));
    });
    c.add(txt(scene, GAME_W / 2, GAME_H - 22, scene.sys.game.device.input.touch ? 'tap outside to close' : 'L close', { color: '#8a847c' }).setOrigin(0.5, 0));
    c.setScrollFactor(0, 0, true);
    this.root = c;
  }
  close() { this.root.destroy(); this.onClose(); }
}

/** Achievements, 8 to a page: earned ones bright with a star, the rest dim. */
export class AchievementsPanel {
  readonly root: Phaser.GameObjects.Container;
  private page = 0;
  private rows: [Phaser.GameObjects.BitmapText, Phaser.GameObjects.BitmapText][] = [];
  private pageText: Phaser.GameObjects.BitmapText;
  private readonly per = 6;
  constructor(private scene: Phaser.Scene, private list: { id: string; name: string; desc: string }[], private earned: string[], private onClose: () => void) {
    const c = scene.add.container(0, 0).setDepth(985);
    c.add(frame(scene, 308, 164, () => this.close()));
    c.add(txt(scene, GAME_W / 2, 14, `Achievements  ${list.filter(a => earned.includes(a.id)).length}/${list.length}`).setOrigin(0.5, 0));
    for (let i = 0; i < this.per; i++) {
      const name = txt(scene, 18, 28 + i * 20, '');
      const desc = txt(scene, 30, 37 + i * 20, '');
      c.add([name, desc]);
      this.rows.push([name, desc]);
    }
    this.pageText = txt(scene, GAME_W / 2, GAME_H - 20, '', { color: '#8a847c' }).setOrigin(0.5, 0);
    c.add(this.pageText);
    c.setScrollFactor(0, 0, true);
    this.root = c;
    this.draw();
  }
  private pages() { return Math.ceil(this.list.length / this.per); }
  private draw() {
    const shown = this.list.slice(this.page * this.per, (this.page + 1) * this.per);
    this.rows.forEach(([n, d], i) => {
      const a = shown[i];
      if (!a) { n.setText(''); d.setText(''); return; }
      const got = this.earned.includes(a.id);
      n.setText(`${got ? '*' : '-'} ${a.name}`).setTint(got ? 0xe8c860 : 0x9a96a0);
      d.setText(a.desc).setTint(got ? 0xd8d4cc : 0x6a6670);
    });
    const touch = this.scene.sys.game.device.input.touch;
    this.pageText.setText(`page ${this.page + 1}/${this.pages()}   ${touch ? 'tap right to turn' : 'A/D turn   L close'}`);
  }
  left() { this.page = (this.page + this.pages() - 1) % this.pages(); this.draw(); }
  right() { this.page = (this.page + 1) % this.pages(); this.draw(); }
  close() { this.root.destroy(); this.onClose(); }
}
