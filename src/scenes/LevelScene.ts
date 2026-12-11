import Phaser from 'phaser';
import { ALBINO_DAY_BURN, BLAST, SHADOW_STEP, SCORE, CAMERA, FLIGHT, GAME_H, GAME_W, SLOW_TIME } from '../config';
import itemsData from '../data/items.json';
import regionsData from '../data/regions.json';
import { Crow, Perch, Zone } from '../systems/crow';
import { Cat, CarLane, Farmer, Hazard, Owl, Slate, Sparks } from '../systems/hazards';
import { Controls } from '../systems/input';
import { BANDS, BandId, bandFull, bandLevel, bandSteps, SEASONS, state } from '../systems/state';
import { bestFind, hatchling, lookFor, makeClutch, CrowData, SECRET_ITEMS, secretsFound, SPECTRUM_ITEMS, spectrumFound } from '../systems/lineage';
import { AchievementsPanel, ClutchPanel, LineagePanel } from '../systems/panels';
import { makeCrowView } from '../systems/crow';
import { txt } from '../systems/text';
import { saveGame } from '../systems/save';
import { sfx } from '../systems/sfx';
import { RestorePipeline } from '../systems/restorePipeline';
import { ACHIEVEMENTS, checkAchievements } from '../systems/achievements';
if (import.meta.env.DEV) (window as any).__state = state;
import { buildWorld, Exit, perchBelow, Region } from '../systems/world';

interface ItemDef { id: string; name: string; rarity: string; band?: string; flavor: string }
const ITEMS: ItemDef[] = itemsData as ItemDef[];
// Auto pickup: on by default, G toggles it; remembered on this device.
const AUTO_KEY = 'the-crow.autograb';
let auto: boolean | null = null;
const autoGrab = () => {
  if (auto === null) { try { auto = localStorage.getItem(AUTO_KEY) !== 'off'; } catch { auto = true; } }
  return auto;
};
const toggleAutoGrab = () => {
  auto = !autoGrab();
  try { localStorage.setItem(AUTO_KEY, auto ? 'on' : 'off'); } catch { /* storage blocked: still toggles for now */ }
  return auto;
};
const itemDef = (id: string) => ITEMS.find(i => i.id === id)!;
/** Resonant and secret objects are carried in the beak to the nest; other finds go in the bag. */
const carries = (id: string) => ['resonant', 'secret', 'spectrum'].includes(itemDef(id).rarity);
const REGIONS = regionsData as unknown as Region[];

const GRAB_RANGE = 14;

// Sky keyframes from dawn to dusk (the run timer).
const SKY: [number, number][] = [[0, 0xe4b89c], [0.2, 0x92b8e4], [0.7, 0x8eb2e0], [0.88, 0xc88a7a], [1, 0x5a4c80]];
function skyColor(t: number) {
  for (let i = 1; i < SKY.length; i++) {
    if (t <= SKY[i][0]) {
      const [t0, c0] = SKY[i - 1], [t1, c1] = SKY[i];
      const k = (t - t0) / (t1 - t0);
      const a = Phaser.Display.Color.IntegerToColor(c0), b = Phaser.Display.Color.IntegerToColor(c1);
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, 1, k);
      return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    }
  }
  return SKY[SKY.length - 1][1];
}

class Pickup {
  vy = 0;
  vx = 0;
  resting: Perch | null = null;
  sprite: Phaser.GameObjects.Image;
  glint: Phaser.GameObjects.Image | null = null;
  private t = Math.random() * 3;
  wait = 0; // seconds before it can be picked up again (after being knocked loose)
  constructor(scene: Phaser.Scene, public id: string, public x: number, public y: number) {
    this.sprite = scene.add.image(x, y, `item-${id}`).setOrigin(0.5, 1).setDepth(30);
    if (['resonant', 'spectrum'].includes(itemDef(id).rarity)) this.glint = scene.add.image(x, y - 6, 'glint').setDepth(31).setAlpha(0);
  }
  update(dt: number, perches: Perch[]) {
    this.wait = Math.max(0, this.wait - dt);
    if (!this.resting) {
      const prevY = this.y;
      this.vy = Math.min(200, this.vy + 400 * dt);
      this.x += this.vx * dt;
      this.vx *= 0.98;
      this.y += this.vy * dt;
      for (const p of perches) {
        if (this.x >= p.x && this.x <= p.x + p.w && prevY <= p.y && this.y >= p.y) { this.y = p.y; this.resting = p; break; }
      }
    }
    this.t += dt;
    const bob = this.resting ? Math.round(Math.sin(this.t * 3) * 0.6) : 0;
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y) + bob - 1);
    if (this.glint) {
      const k = (this.t % 2.2) / 2.2;
      this.glint.setPosition(Math.round(this.x) + 3, Math.round(this.y) - 8).setAlpha(k < 0.25 ? Math.sin(k / 0.25 * Math.PI) : 0);
    }
  }
  destroy() { this.sprite.destroy(); this.glint?.destroy(); }
}

export class LevelScene extends Phaser.Scene {
  private region!: Region;
  private spawnKey = 'default';
  private crow!: Crow;
  private controls!: Controls;
  private perches: Perch[] = [];
  private zones: Zone[] = [];
  private hazards: Hazard[] = [];
  private pickups: Pickup[] = [];
  private animated: ((dt: number) => void)[] = [];
  private nest: Perch | null = null;
  private shelfAnchor: { x: number; y: number } | null = null;
  private shelfIcons: Phaser.GameObjects.Image[] = [];
  private sky!: Phaser.GameObjects.Image;
  private leaving = false;
  private duskWarned = false;
  private blockedShown = false;
  private newDayQueued = false;
  private skySun?: Phaser.GameObjects.Arc;
  private skySunGlow?: Phaser.GameObjects.Arc;
  private timeText?: Phaser.GameObjects.BitmapText;
  private fx: RestorePipeline | null = null;
  private shownLevels: Record<string, number> = {};
  private slowT = 0;
  private slowCd = 0;
  private glintTimer = 0;
  private bandPips: Phaser.GameObjects.Rectangle[] = [];
  private slowMeter?: Phaser.GameObjects.Rectangle;
  private slowMeterBg?: Phaser.GameObjects.Rectangle;
  private slowBtn: Phaser.GameObjects.GameObject[] = [];
  private modal: ClutchPanel | LineagePanel | AchievementsPanel | null = null;
  private retiredPerch: Perch | null = null;
  private autosave = 0;

  // HUD
  private staminaBar!: Phaser.GameObjects.Rectangle;
  private carrySlot!: Phaser.GameObjects.Image;
  private sun?: Phaser.GameObjects.Arc;
  private pointsText!: Phaser.GameObjects.BitmapText;
  private dayText!: Phaser.GameObjects.BitmapText;
  private toastText!: Phaser.GameObjects.BitmapText;
  private grabHint!: Phaser.GameObjects.BitmapText;
  private debug!: Phaser.GameObjects.BitmapText;
  private showDebug = false;

  // Shelf panel
  private shelfPanel!: Phaser.GameObjects.Container;
  private shelfOpen = false;
  private shelfSel = 0;
  private shelfSlots: { frame: Phaser.GameObjects.Rectangle; icon: Phaser.GameObjects.Image }[] = [];
  private shelfName!: Phaser.GameObjects.BitmapText;
  private shelfFlavor!: Phaser.GameObjects.BitmapText;
  private shelfTitle!: Phaser.GameObjects.BitmapText;

  constructor() { super('Level'); }

  init(data: { region?: string; spawn?: string }) {
    this.region = REGIONS.find(r => r.id === (data.region ?? 'home'))!;
    this.spawnKey = data.spawn ?? 'default';
    this.leaving = false;
    this.duskWarned = false; this.newDayQueued = false;
    this.slowT = 0;
    // Objects from the last scene are destroyed on restart; drop references to them.
    this.sun = undefined; this.skySun = undefined; this.skySunGlow = undefined; this.timeText = undefined;
    this.bandPips = []; this.slowBtn = []; this.modal = null;
    this.retiredViews = []; this.elderCaws = []; this.wasOnNest = false;
    this.shelfOpen = false;
    this.pickups = []; this.hazards = []; this.shelfIcons = []; this.shelfSlots = [];
  }

  create() {
    const r = this.region;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, r.width, r.height);
    cam.roundPixels = true;
    this.sky = this.add.image(0, 0, 'sky').setOrigin(0).setScrollFactor(0).setDepth(0).setTint(skyColor(state.dayT));

    // A big sun arcs across the sky, behind the hills, so time left reads at a glance.
    if (r.dayTimer) {
      this.skySunGlow = this.add.circle(0, 0, 16, 0xfff0c0, 0.25).setScrollFactor(0).setDepth(0.5);
      this.skySun = this.add.circle(0, 0, 9, 0xfff4d0).setScrollFactor(0).setDepth(0.6);
    }
    const w = buildWorld(this, r);
    this.perches = w.perches; this.zones = w.zones; this.animated = w.animated;
    this.nest = w.nest; this.shelfAnchor = w.shelfAnchor; this.retiredPerch = w.retired;
    this.drawRetired();
    for (const roof of w.catRoofs) this.hazards.push(new Cat(this, roof));
    if (w.carLane) this.hazards.push(new CarLane(this, r.width, r.groundY));
    for (const h of r.hazards ?? []) {
      if (h.type === 'farmer') this.hazards.push(new Farmer(this, h.x1, h.x2, r.groundY));
      else if (h.type === 'sparks') this.hazards.push(new Sparks(this, h.x, r.groundY - h.up, h.every));
      else if (h.type === 'slate') this.hazards.push(new Slate(this, h.x, r.groundY - h.up, r.groundY));
      else if (h.type === 'owl') this.hazards.push(new Owl(this, h.x, r.groundY - h.up));
    }

    // Items not yet on the shelf (or in the beak) wait at their spawn points.
    for (const s of r.items) {
      if (state.carried === s.id || state.bag.includes(s.id)) continue;
      // Resonant objects stay hidden until enough points reveal them.
      if (itemDef(s.id).rarity === 'resonant' && (state.shelf.includes(s.id) || !state.revealed.includes(s.id))) continue;
      // Secret objects are always out there, unlit, until they are home.
      if (['secret', 'spectrum'].includes(itemDef(s.id).rarity) && state.shelf.includes(s.id)) continue;
      this.spawnItem(s.id, s.x, s.up);
    }
    this.refreshShelfDisplay();

    this.controls = new Controls(this);
    const [sx, sy] = r.spawns[this.spawnKey] ?? r.spawns.default;
    this.crow = new Crow(this, sx, sy, lookFor(state.crow));
    this.crow.placeOn(perchBelow(this.perches, sx, sy), sx, sy);
    this.crow.onFlap = () => sfx.flap();
    this.crow.bounds.bottom = r.groundY;
    if (this.spawnKey === 'right') this.crow.facing = -1;
    this.crow.update(0, this.controls, this.perches, this.zones);
    cam.startFollow(this.crow.view, true, CAMERA.lerp, CAMERA.lerp, 0, 10);
    cam.fadeIn(250);
    if (this.renderer.type === Phaser.WEBGL) {
      cam.setPostPipeline('Restore');
      this.fx = cam.getPostPipeline('Restore') as RestorePipeline;
    }
    for (const b of BANDS) this.shownLevels[b.id] = bandLevel(b.id);
    this.applyFx();

    this.buildHud();
    this.buildShelfPanel();
    this.input.keyboard!.on('keydown-BACKTICK', () => { this.showDebug = !this.showDebug; this.debug.setVisible(this.showDebug); });
    this.input.keyboard!.on('keydown-F1', () => { this.showDebug = !this.showDebug; this.debug.setVisible(this.showDebug); });

    saveGame();
    const onHide = () => { if (document.visibilityState === 'hidden') saveGame(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', saveGame);
    this.events.once('shutdown', () => { document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', saveGame); });
    this.input.keyboard!.on('keydown-G', () => this.toast(toggleAutoGrab() ? 'Auto pickup on.' : 'Auto pickup off. Press E to grab.', 1400));
    this.input.keyboard!.on('keydown-M', () => this.toast(sfx.toggleMute() ? 'Sound off.' : 'Sound on.', 900));
    this.input.on('pointerdown', () => sfx.unlock());
    this.input.keyboard!.on('keydown', () => sfx.unlock());

    if (state.pendingToast) { this.toast(state.pendingToast); state.pendingToast = null; }
    else if (r.dayTimer && state.dayT === 0) this.toast(`Dawn. ${this.seasonName()} for ${state.crow.name}.\nBack before dusk.`);
    if (state.clutch) this.time.delayedCall(700, () => this.openClutch());
    if (r.id === 'prism') this.time.delayedCall(1500, () => this.ach('reach_prism'));
    this.time.delayedCall(800, () => this.ach());
  }

  // ---------- HUD ----------
  private buildHud() {
    const hud = (o: Phaser.GameObjects.GameObject & { setScrollFactor: (n: number) => any; setDepth: (n: number) => any }, d = 900) => o.setScrollFactor(0).setDepth(d);
    hud(this.add.rectangle(6, 6, 52, 6, 0x000000, 0.5).setOrigin(0));
    this.staminaBar = hud(this.add.rectangle(7, 7, 50, 4, 0xf2f2f2).setOrigin(0), 901);
    hud(this.add.rectangle(68, 9, 13, 13, 0x000000, 0.5).setStrokeStyle(1, 0xffffff, 0.4));
    this.carrySlot = hud(this.add.image(68, 9, 'px').setVisible(false), 901);
    // Steps of the band this region restores: small pips under the stamina bar.
    const band = this.pipBand();
    const hasResonant = this.region.items.some(s => itemDef(s.id).rarity === 'resonant');
    for (let i = 0; i < (hasResonant ? band.steps : 0); i++) {
      hud(this.add.rectangle(8 + i * 7, 15, 4, 4, 0x000000, 0.45).setStrokeStyle(1, 0xffffff, 0.5));
      this.bandPips.push(hud(this.add.rectangle(8 + i * 7, 15, 3, 3, Phaser.Display.Color.HexStringToColor((band as any).color).color), 901));
    }
    this.slowMeterBg = hud(this.add.rectangle(6, 20, 28, 3, 0x000000, 0.45).setOrigin(0));
    this.slowMeter = hud(this.add.rectangle(6, 20, 28, 3, 0xc8d4ec).setOrigin(0), 901);

    if (this.region.dayTimer) {
      hud(this.add.rectangle(GAME_W - 70, 7, 64, 4, 0x000000, 0.45).setOrigin(0));
      hud(this.add.rectangle(GAME_W - 70 + 64 * 0.88, 7, 64 * 0.12, 4, 0x5e5468, 0.8).setOrigin(0), 901);
      this.sun = hud(this.add.circle(GAME_W - 70, 9, 3, 0xfff4d0), 902);
      this.timeText = hud(txt(this, GAME_W - 74, 4, '').setOrigin(1, 0));
    }
    this.pointsText = hud(txt(this, 88, 4, '').setVisible(!!this.target()));
    this.dayText = hud(txt(this, GAME_W - 6, this.region.dayTimer ? 14 : 4, '').setOrigin(1, 0));

    this.toastText = hud(txt(this, GAME_W / 2, GAME_H - 30, '', { maxWidth: 270, center: true }).setOrigin(0.5, 1).setAlpha(0), 905);
    this.grabHint = txt(this, 0, 0, 'E').setOrigin(0.5, 1).setDepth(60).setVisible(false);
    this.debug = hud(txt(this, 6, 24, '').setVisible(this.showDebug));

    // Touch buttons
    if (this.sys.game.device.input.touch) {
      const mkBtn = (x: number, y: number, label: string, action: 'grab' | 'shelf' | 'slow' | 'book', r = 11) => {
        const c = hud(this.add.circle(x, y, r, 0xffffff, 0.15).setStrokeStyle(1, 0xffffff, 0.4), 950);
        hud(txt(this, x, y, label).setOrigin(0.5), 951);
        this.controls.bindButton(c, action);
      };
      mkBtn(GAME_W - 18, GAME_H - 20, 'grab', 'grab', 13);
      const sc = hud(this.add.circle(GAME_W - 46, GAME_H - 14, 10, 0xffffff, 0.15).setStrokeStyle(1, 0xffffff, 0.4), 950);
      const st = hud(txt(this, GAME_W - 46, GAME_H - 14, this.power() === 'blast' ? 'spark' : this.power() === 'all' ? 'all' : this.power() === 'shadow' ? 'step' : 'slow').setOrigin(0.5), 951);
      this.controls.bindButton(sc, 'slow');
      this.slowBtn = [sc, st];
      mkBtn(GAME_W - 16, 34, 'shelf', 'shelf', 10);
      mkBtn(GAME_W - 16, 58, 'book', 'book', 10);
      this.grabHint.setText('grab');
    }
  }

  private toastTween?: Phaser.Tweens.TweenChain;
  private toast(msg: string, hold = 3200) {
    this.toastTween?.stop();
    this.toastText.setText(msg).setAlpha(0);
    this.toastTween = this.tweens.chain({ targets: this.toastText, tweens: [
      { alpha: 1, duration: 250 }, { alpha: 1, duration: hold }, { alpha: 0, duration: 600 },
    ] });
  }

  private updateHud() {
    const s = this.crow.stamina / FLIGHT.staminaMax;
    this.staminaBar.width = 50 * s;
    this.staminaBar.fillColor = s < FLIGHT.flapStaminaCost / FLIGHT.staminaMax ? 0xd06050 : 0xf2f2f2;
    if (state.carried) this.carrySlot.setTexture(`item-${state.carried}`).setVisible(true);
    else this.carrySlot.setVisible(false);
    this.pointsText.setText(`${state.points}/${this.target()} pts`);
    if (this.sun) this.sun.x = GAME_W - 70 + 64 * state.dayT;
    if (this.timeText) {
      const left = Math.ceil((1 - state.dayT) * (this.region.dayLengthSec ?? hatchling(state.crow.type).dayLength));
      this.timeText.setText(`${left}s`).setTint(state.dayT > 0.88 ? 0xff8a6a : 0xffffff);
    }
    if (this.skySun && this.skySunGlow) {
      // Rises at the left horizon, peaks at noon, sets at the right; warms and swells toward dusk.
      const t = state.dayT;
      const x = 20 + (GAME_W - 40) * t, y = 150 - Math.sin(Math.PI * t) * 120;
      const warm = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0xfff4d0), Phaser.Display.Color.ValueToColor(0xff8a4a), 100, Math.max(0, t - 0.6) / 0.4 * 100);
      const col = Phaser.Display.Color.GetColor(warm.r, warm.g, warm.b);
      this.skySun.setPosition(Math.round(x), Math.round(y)).setFillStyle(col).setRadius(9 + Math.max(0, t - 0.7) * 10);
      this.skySunGlow.setPosition(Math.round(x), Math.round(y)).setFillStyle(col, 0.25);
    }
    this.dayText.setText(`${this.seasonName()}  ${state.crow.name}`);
    const steps = bandSteps(this.pipBand().id);
    this.bandPips.forEach((p, i) => p.setVisible(i < steps));
    const unlocked = this.power() !== null;
    this.slowMeterBg?.setVisible(unlocked);
    this.slowMeter?.setVisible(unlocked);
    if (this.slowMeter) {
      const cd = this.power() === 'all' ? SLOW_TIME.cooldown : this.power() === 'blast' ? BLAST.cooldown : this.power() === 'shadow' ? SHADOW_STEP.cooldown : SLOW_TIME.cooldown;
      const k = this.slowT > 0 ? this.slowT / hatchling(state.crow.type).slowTime : 1 - this.slowCd / cd;
      this.slowMeter.width = 28 * k;
      this.slowMeter.setAlpha(this.slowCd > 0 && this.slowT === 0 ? 0.45 : 1);
    }
    this.slowBtn.forEach(o => (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(unlocked));
    if (this.showDebug) {
      const c = this.crow;
      const st = c.perch ? `perched (${c.perch.kind})` : c.inUpdraft ? 'updraft' : c.gliding ? 'gliding' : 'flying';
      this.debug.setText(`${st}\nx ${c.x | 0} y ${c.y | 0}\nfps ${this.game.loop.actualFps.toFixed(0)}`);
    }
  }

  private refreshShelfDisplay() {
    this.shelfIcons.forEach(i => i.destroy());
    this.shelfIcons = [];
    if (!this.shelfAnchor) return;
    // Three staggered rows of 12, back row first, each row a little lower and in front.
    state.shelf.forEach((id, i) => {
      const row = Math.floor(i / 12), col = i % 12;
      const x = this.shelfAnchor!.x - 41 + col * 7.5 + (row % 2) * 3.5;
      const y = this.shelfAnchor!.y - 1 + row * 3;
      this.shelfIcons.push(this.add.image(Math.round(x), y, `item-${id}`).setOrigin(0.5, 1).setDepth(13 + row * 0.1));
    });
  }

  // ---------- Shelf panel ----------
  private buildShelfPanel() {
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(980).setVisible(false);
    const dim = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.55).setOrigin(0).setInteractive();
    dim.on('pointerdown', (_p: unknown, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => { ev.stopPropagation(); this.closeShelf(); });
    const panel = this.add.rectangle(GAME_W / 2, GAME_H / 2, 264, 150, 0x2a2826, 0.96).setStrokeStyle(1, 0x8a847c).setInteractive();
    panel.on('pointerdown', (_p: unknown, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => ev.stopPropagation());
    this.shelfTitle = txt(this, GAME_W / 2, 22, '').setOrigin(0.5, 0);
    c.add([dim, panel, this.shelfTitle]);
    for (let i = 0; i < ITEMS.length; i++) {
      const x = GAME_W / 2 - 112 + (i % 9) * 28, y = 42 + Math.floor(i / 9) * 20;
      const frame = this.add.rectangle(x, y, 18, 18, 0x000000, 0.35).setStrokeStyle(1, 0x6a6460).setInteractive();
      frame.on('pointerdown', (_p: unknown, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => { ev.stopPropagation(); this.shelfSel = i; this.refreshShelfPanel(); });
      const icon = this.add.image(x, y, 'px').setScale(1.5);
      c.add([frame, icon]);
      this.shelfSlots.push({ frame, icon });
    }
    this.shelfName = txt(this, GAME_W / 2, 118, '').setOrigin(0.5, 0);
    this.shelfFlavor = txt(this, GAME_W / 2, 129, '', { color: '#c8c4bc', center: true, maxWidth: 246 }).setOrigin(0.5, 0);
    const hint = txt(this, GAME_W / 2, GAME_H - 26, 'A/D browse   T close', { color: '#8a847c' }).setOrigin(0.5, 0);
    if (this.sys.game.device.input.touch) hint.setText('tap outside to close');
    c.add([this.shelfName, this.shelfFlavor, hint]);
    c.setScrollFactor(0, 0, true);
    this.shelfPanel = c;
  }

  private openShelf() {
    this.shelfOpen = true;
    this.toastTween?.stop(); this.toastText.setAlpha(0);
    this.shelfSel = Math.max(0, state.shelf.length - 1);
    this.refreshShelfPanel();
    this.shelfPanel.setVisible(true);
  }
  private closeShelf() { this.shelfOpen = false; this.shelfPanel.setVisible(false); }

  private refreshShelfPanel() {
    this.shelfTitle.setText(`Treasure shelf  ${state.shelf.length}/${ITEMS.length}`);
    this.shelfSlots.forEach((s, i) => {
      const id = state.shelf[i];
      if (id) s.icon.setTexture(`item-${id}`).setVisible(true); else s.icon.setVisible(false);
      s.frame.setStrokeStyle(1, i === this.shelfSel ? 0xffffff : 0x6a6460);
    });
    const id = state.shelf[this.shelfSel];
    if (id) { const d = itemDef(id); this.shelfName.setText(d.name); this.shelfFlavor.setText(d.flavor); }
    else { this.shelfName.setText(state.shelf.length ? '' : 'Nothing yet.'); this.shelfFlavor.setText(state.shelf.length ? '' : 'Bring shinies back to the nest.'); }
  }

  // ---------- Items ----------
  private spawnItem(id: string, x: number, up: number) {
    const y = this.region.groundY - up;
    const p = new Pickup(this, id, x, y);
    const under = perchBelow(this.perches, x, y);
    if (under) { p.y = under.y; p.resting = under; }
    this.pickups.push(p);
    return p;
  }

  /** What the ability button (Shift / touch) does for this crow, if anything yet. */
  private power(): 'slow' | 'blast' | 'shadow' | 'all' | null {
    if (state.crow.type === 'resonant') return 'all';
    if (state.crow.type === 'redeyed') return 'blast';
    if (state.crow.type === 'ebony') return 'shadow';
    if (state.crow.type === 'albino') return 'slow'; // its own speed-up, no colour needed
    return bandFull('grey') ? 'slow' : null;
  }

  /** The band whose steps the HUD pips show: the one this region's resonant objects restore. */
  private pipBand() {
    const res = this.region.items.map(s => itemDef(s.id)).find(d => d.rarity === 'resonant' && d.band);
    return BANDS.find(b => b.id === (res?.band ?? BANDS.find(x => !bandFull(x.id))?.id ?? 'green'))!;
  }

  /** Ebony: melt into shadow and step out a short way ahead (works in the air too). */
  private shadowStep() {
    this.slowCd = SHADOW_STEP.cooldown;
    const c = this.crow, from = { x: c.x, y: c.y };
    const dir = this.controls.steer !== 0 ? Math.sign(this.controls.steer) : c.facing;
    const to = Phaser.Math.Clamp(c.x + dir * SHADOW_STEP.distance, 2, this.region.width - 2);
    // Anything the shadow passes through comes along (same rules as a normal grab).
    const lo = Math.min(from.x, to), hi = Math.max(from.x, to);
    for (const p of [...this.pickups]) {
      if (p.wait > 0 || p.x < lo - 4 || p.x > hi + 4 || Math.abs((p.y - 4) - (from.y - 4)) > 12) continue;
      if (carries(p.id) && state.carried) continue;
      this.grab(p);
      this.ach('shadow_thief');
    }
    c.shadowTo(to);
    for (const p of [from, { x: c.x, y: c.y }]) {
      for (let i = 0; i < 5; i++) {
        const s = this.add.image(p.x + Phaser.Math.Between(-5, 5), p.y - 6 + Phaser.Math.Between(-4, 4), 'smoke').setTint(0x100c18).setDepth(55).setAlpha(0.8);
        this.tweens.add({ targets: s, alpha: 0, y: s.y - 8, scale: 1.6, duration: 450, onComplete: () => s.destroy() });
      }
    }
    c.view.setAlpha(0.2);
    this.tweens.add({ targets: c.view, alpha: 1, duration: 250 });
    c.invuln = Math.max(c.invuln, 0.4); // a moment untouchable as it reforms
    sfx.slow();
  }

  private blast() {
    this.slowCd = BLAST.cooldown;
    const { x, y } = this.crow;
    const ring = this.add.circle(x, y - 6, 4, 0xff7a3a, 0.5).setStrokeStyle(2, 0xffc070).setDepth(70);
    this.tweens.add({ targets: ring, radius: BLAST.radius, alpha: 0, duration: 350, onComplete: () => ring.destroy() });
    this.cameras.main.shake(100, 0.004);
    sfx.hit();
    let n = 0;
    for (const h of this.hazards) if (h.blast?.(x, y - 6, BLAST.radius)) n++;
    if (n) { this.toast(n > 1 ? 'Scattered!' : 'Blasted!', 1000); this.ach('spark'); }
  }

  /** An exit opens once every resonant object of its band is home in the nest. */
  private opened(ex: Exit) {
    return !ex.requires || bandFull(ex.requires as BandId);
  }

  private frontier() {
    let id = 'ashspire';
    for (;;) {
      const ex = (REGIONS as Region[]).find(x => x.id === id)?.exits.right;
      if (!ex || !this.opened(ex)) return id;
      id = ex.to;
    }
  }

  private target() { return this.region.pointsToReveal ?? 0; }

  /** Enough points reveal the region's next hidden resonant object. */
  private checkReveal() {
    const t = this.target();
    if (!t || state.points < t) return;
    const next = this.region.items.find(s => itemDef(s.id).rarity === 'resonant' && !state.revealed.includes(s.id) && !state.shelf.includes(s.id));
    if (!next) return;
    state.points -= t;
    state.revealed.push(next.id);
    const p = this.spawnItem(next.id, next.x, next.up);
    this.time.delayedCall(400, () => sfx.hum());
    const dir = p.x < this.crow.x ? 'west' : 'east';
    this.toast(`Something hums, off to the ${dir}.\nA resonant thing has woken.`, 4000);
    saveGame();
  }

  private nearestPickup() {
    let best: Pickup | null = null, bd = GRAB_RANGE;
    for (const p of this.pickups) {
      if (state.carried && carries(p.id)) continue;
      if (p.wait > 0) continue;
      const d = Phaser.Math.Distance.Between(this.crow.x, this.crow.y - 4, p.x, p.y - 4);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  private grab(p: Pickup) {
    sfx.pickup();
    p.destroy();
    this.pickups = this.pickups.filter(q => q !== p);
    const d = itemDef(p.id);
    if (d.rarity === 'spectrum') {
      state.carried = p.id;
      this.toast(`${d.name}\n${d.flavor}\nCarry it home to the nest.`);
      return;
    }
    if (d.rarity === 'secret') {
      state.carried = p.id;
      this.toast(`${d.name}\n${d.flavor}\nSomething in it wants to go home.`);
      return;
    }
    if (d.rarity === 'resonant') {
      state.carried = p.id;
      this.toast(`${d.name}\n${d.flavor}\nCarry it home to the nest.`);
      return;
    }
    // Common finds go in the bag and count as points right away.
    const v = SCORE.value[d.rarity] ?? 1;
    state.bag.push(p.id);
    state.points += v;
    if (!state.shelf.includes(p.id)) state.shelf.push(p.id), this.refreshShelfDisplay();
    if (!state.crow.found.includes(p.id)) state.crow.found.push(p.id);
    this.toast(`${d.name}  +${v}`, 1200);
    this.checkReveal();
  }

  /** A hit costs the carried resonant object, or else the last find in the bag. */
  private loseSomething(vx: number) {
    if (state.carried) return this.dropCarried(vx);
    const id = state.bag.pop();
    if (!id) return;
    state.points = Math.max(0, state.points - (SCORE.value[itemDef(id).rarity] ?? 1));
    const p = new Pickup(this, id, this.crow.x, this.crow.y - 4);
    p.vx = vx; p.vy = -50; p.wait = 1.5;
    this.pickups.push(p);
    sfx.drop();
    this.toast(`Dropped the ${itemDef(id).name.toLowerCase()}.`, 1200);
  }

  private dropCarried(vx = 0) {
    if (!state.carried) return;
    const p = new Pickup(this, state.carried, this.crow.x, this.crow.y - 4);
    p.vx = vx; p.vy = -40; p.wait = 1.5;
    sfx.drop();
    this.pickups.push(p);
    state.carried = null;
  }

  private deposit() {
    const id = state.carried!;
    state.carried = null;
    state.shelf.push(id);
    state.crow.found.push(id);
    this.refreshShelfDisplay();
    sfx.deposit();
    const d = itemDef(id);
    if (d.rarity === 'resonant' && d.band) {
      const band = d.band as BandId;
      this.restoreTo(band, bandLevel(band));
      this.time.delayedCall(300, () => sfx.hum());
      if (bandFull(band)) {
        const key = this.sys.game.device.input.touch ? 'the slow button' : 'Shift';
        const name = BANDS.find(b => b.id === band)!.name.toLowerCase();
        const msg = band === 'grey'
          ? `The grey comes back as silver.\nTime bends a little in your wings. (${key})`
          : `The ${name} is back in the world.\nNew eggs may carry it.`;
        this.time.delayedCall(3600, () => this.toast(msg, 4500));
        this.toast(`${d.name} placed in the nest.`);
      } else {
        this.toast(`${d.name} placed in the nest.\nSomething in the sky remembers.`);
      }
    } else if (d.rarity === 'spectrum') {
      const n = spectrumFound();
      this.toast(n === SPECTRUM_ITEMS.length
        ? `${d.name} placed in the nest.\nThe whole spectrum shines. A pale egg will come.`
        : `${d.name} placed in the nest.\nThe light is coming together. (${n} of ${SPECTRUM_ITEMS.length})`, 4000);
    } else if (d.rarity === 'secret') {
      const n = secretsFound();
      this.toast(n === SECRET_ITEMS.length
        ? `${d.name} placed in the nest.\nThe shadows gather. A dark egg will come.`
        : `${d.name} placed in the nest.\nA shadow stirs. (${n} of ${SECRET_ITEMS.length})`, 4000);
    } else {
      this.toast(`${d.name} placed on the shelf.`, 1800);
    }
    this.cameras.main.flash(200, 255, 255, 255, false);
    saveGame();
  }

  // ---------- Color restore ----------
  private restoreTo(band: string, level: number) {
    this.tweens.add({ targets: this.shownLevels, [band]: level, duration: 2600, ease: 'Sine.easeInOut' });
  }

  private applyFx() {
    if (!this.fx) return;
    Object.assign(this.fx.levels, this.shownLevels);
    // Silver fades in as the Grey band's final step lands.
    this.fx.silver = Phaser.Math.Clamp((this.shownLevels.grey - 0.67) / 0.33, 0, 1);
    this.fx.slow = Phaser.Math.Linear(this.fx.slow, this.slowT > 0 ? 1 : 0, 0.15);
  }

  /** Little silver glints on roofs, wires and the pillar once Grey is full. */
  private silverGlints(dt: number) {
    if (!bandFull('grey')) return;
    this.glintTimer -= dt;
    if (this.glintTimer > 0) return;
    this.glintTimer = 0.25;
    const cam = this.cameras.main.worldView;
    const vis = this.perches.filter(p => p.kind !== 'ground' && p.x + p.w > cam.x && p.x < cam.right && p.y > cam.y && p.y < cam.bottom);
    if (!vis.length) return;
    const p = Phaser.Utils.Array.GetRandom(vis);
    const g = this.add.image(Math.round(p.x + Math.random() * p.w), p.y - 1, 'glint').setDepth(35).setAlpha(0).setTint(0xe8f0ff);
    this.tweens.add({ targets: g, alpha: 0.9, duration: 220, yoyo: true, onComplete: () => g.destroy() });
  }

  // ---------- Generations ----------
  private seasonName() { return SEASONS[(state.season - 1) % SEASONS.length]; }

  private retiredViews: Phaser.GameObjects.Container[] = [];
  private elderCaws: (() => void)[] = [];
  private wasOnNest = false;
  /** Retired crows sit along the high branch, newest nearest the trunk. */
  private drawRetired() {
    this.retiredViews.forEach(v => v.destroy());
    this.retiredViews = [];
    this.elderCaws = [];
    const p = this.retiredPerch;
    if (!p || !state.lineage.length) return;
    const n = state.lineage.length;
    const step = Math.min(12, (p.w - 8) / Math.max(1, n - 1));
    state.lineage.forEach((l, i) => {
      const home = p.x + p.w - 6 - (n - 1 - i) * step;
      const v = makeCrowView(this, lookFor(l)).container.setPosition(Math.round(home), p.y).setDepth(48);
      const parts = v.list as Phaser.GameObjects.Sprite[];
      this.retiredViews.push(v);
      this.animateElder(v, parts, home, p.x + 4, p.x + p.w - 4);
    });
  }

  /**
   * The murder: each retired crow idles on its own clock. Blinks, a shuffle along
   * the branch and back, a turn, a wing ruffle, a preen (a little bow), then rests.
   * Crow frames: 0-2 flap, 3 perched, 5-6 walk, 7 flare, 8 blink.
   */
  private animateElder(v: Phaser.GameObjects.Container, parts: Phaser.GameObjects.Sprite[], home: number, minX: number, maxX: number) {
    let cawT = -1;
    this.elderCaws.push(() => { cawT = Phaser.Math.FloatBetween(0.05, 0.7); });
    let face = -1, x = home, act = 'rest', t = Phaser.Math.FloatBetween(0.5, 3), blink = Phaser.Math.FloatBetween(1, 4), k = 0, target = home;
    const frame = (f: number) => parts.forEach(s => s.setFrame(f).setFlipX(face < 0));
    frame(3);
    this.animated.push(dt => {
      if (!v.active) return;
      t -= dt; k += dt; blink -= dt;
      let f = 3, bob = 0;
      // Greeting: turn toward the nest, then a caw (wings flared, a little hop).
      if (cawT > 0) { cawT -= dt; if (cawT <= 0) { act = 'caw'; t = 0.5; k = 0; face = this.crow.x < x ? -1 : 1; sfx.caw(Phaser.Math.FloatBetween(0.85, 1.2), 0.6); } }
      if (act === 'rest') {
        if (t <= 0) {
          const r = Math.random();
          act = r < 0.3 ? 'shuffle' : r < 0.5 ? 'turn' : r < 0.75 ? 'ruffle' : 'preen';
          t = act === 'shuffle' ? 3 : act === 'ruffle' ? 0.45 : act === 'preen' ? 1.2 : 0.01;
          k = 0;
          if (act === 'shuffle') target = Phaser.Math.Clamp(home + Phaser.Math.Between(-10, 10), minX, maxX);
        }
      } else if (act === 'shuffle') {
        // Hop-step toward a spot, then wander back home.
        const d = target - x;
        if (Math.abs(d) > 0.5) { face = Math.sign(d); x += Math.sign(d) * 10 * dt; f = Math.floor(k * 8) % 2 ? 5 : 6; }
        else if (target !== home) { target = home; }
        else { act = 'rest'; t = Phaser.Math.FloatBetween(2, 6); }
      } else if (act === 'turn') {
        face = -face; act = 'rest'; t = Phaser.Math.FloatBetween(1.5, 5);
      } else if (act === 'ruffle') {
        f = [0, 1, 2, 1][Math.floor(k * 9) % 4];
        if (t <= 0) { act = 'rest'; t = Phaser.Math.FloatBetween(2, 6); }
      } else if (act === 'caw') {
        f = k < 0.25 ? 7 : 3; bob = k < 0.12 ? -1 : 0;
        if (t <= 0) { act = 'rest'; t = Phaser.Math.FloatBetween(1.5, 4); }
      } else if (act === 'preen') {
        // Two little bows, head tucked toward the wing.
        bob = Math.floor(k * 4) % 2;
        if (t <= 0) { act = 'rest'; t = Phaser.Math.FloatBetween(2, 6); }
      }
      if (act === 'rest' && blink < 0.12) f = 8;
      if (blink <= 0) blink = Phaser.Math.FloatBetween(2, 5);
      frame(f);
      v.setPosition(Math.round(x), this.retiredPerch!.y + bob);
    });
  }

  // ---------- Achievements ----------
  private achQueue: string[] = [];
  private achBanner?: Phaser.GameObjects.Container;
  private achTimer = 0;

  /** Check achievements (optionally for a one-off event) and announce any new ones. */
  private ach(event?: string) {
    const got = checkAchievements(event);
    if (!got.length) return;
    for (const a of got) this.achQueue.push(a.name);
    saveGame();
    if (!this.achBanner?.active) this.nextAchBanner();
  }

  private nextAchBanner() {
    const name = this.achQueue.shift();
    if (!name) return;
    const w = Math.max(110, name.length * 6 + 24);
    const bg = this.add.rectangle(0, 0, w, 24, 0x1c1824, 0.92).setStrokeStyle(1, 0xe8c860);
    const t1 = txt(this, 0, -9, 'Achievement', { color: '#e8c860' }).setOrigin(0.5, 0);
    const t2 = txt(this, 0, 1, name).setOrigin(0.5, 0);
    const c = this.add.container(GAME_W / 2, -20, [bg, t1, t2]).setScrollFactor(0).setDepth(990);
    c.setScrollFactor(0, 0, true);
    this.achBanner = c;
    sfx.select();
    this.tweens.chain({ targets: c, tweens: [
      { y: 34, duration: 300, ease: 'Back.easeOut' }, { y: 34, duration: 2200 }, { y: -20, duration: 300 },
    ], onComplete: () => { c.destroy(); this.nextAchBanner(); } });
  }

  private openClutch() {
    if (!state.clutch || this.modal) return;
    this.toastTween?.stop(); this.toastText.setAlpha(0);
    this.modal = new ClutchPanel(this, state.crow.name, state.clutch, (chosen: CrowData) => this.hatch(chosen));
  }

  private hatch(chosen: CrowData) {
    const old = state.crow;
    state.lineage.push({ name: old.name, type: old.type, mutation: old.mutation, gen: old.gen, bestFind: bestFind(old.found) });
    state.crow = chosen;
    state.season = 1;
    state.clutch = null;
    this.modal = null;
    this.drawRetired();
    // Swap the player's sprite for the new crow.
    const { x, y, perch } = this.crow;
    this.crow.view.destroy();
    this.crow = new Crow(this, x, y, lookFor(chosen));
    this.crow.placeOn(perch, x, y);
    this.crow.onFlap = () => sfx.flap();
    this.crow.update(0, this.controls, this.perches, this.zones);
    this.cameras.main.startFollow(this.crow.view, true, CAMERA.lerp, CAMERA.lerp, 0, 10);
    this.cameras.main.flash(300, 255, 255, 255, false);
    saveGame();
    sfx.hum();
    this.toast(`${chosen.name} takes the nest. Spring.\n${old.name} watches from the high branch.`, 4200);
  }

  private openBook() {
    this.toastTween?.stop(); this.toastText.setAlpha(0);
    this.modal = new LineagePanel(this, state.lineage, state.crow, bestFind(state.crow.found), () => { this.modal = null; });
  }

  // ---------- Flow ----------
  private go(region: string, spawn: string) {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Level', { region, spawn }));
  }

  /** Ends the day. Home early (before sundown) keeps every point; caught by dusk keeps only part. */
  private dusk(early = false) {
    if (this.leaving) return;
    state.dayT = 0;
    state.day += 1;
    // Most of the day's points fade overnight; the finds go back where they were.
    if (!early) state.points = Math.floor(state.points * SCORE.keepAtDusk);
    if (early) this.ach('early_home');
    if (!state.hitToday) this.ach('untouched');
    state.hitToday = false;
    state.shieldUsed = false; state.reviveUsed = false;
    state.bag = [];
    const d = state.carried ? itemDef(state.carried).name.toLowerCase() : null;
    const home = early ? 'Home before sundown. You keep every point.\nA new day.' : d ? `Dusk. You glide home with the ${d}.` : 'Dusk. You glide home.';
    state.season += 1;
    if (state.season > hatchling(state.crow.type).lifespan) {
      // The crow's last season is over: a clutch waits in the nest.
      const taken = [...state.lineage.map(l => l.name), state.crow.name];
      state.clutch = makeClutch(state.crow.gen + 1, taken);
      state.pendingToast = home;
    } else {
      state.pendingToast = `${home}\n${this.seasonName()} comes.`;
    }
    saveGame();
    this.go('home', 'default');
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(deltaMs / 1000, 1 / 30);
    this.controls.update();
    const c = this.controls;

    if (this.modal instanceof ClutchPanel) {
      if (c.leftPressed) this.modal.left();
      if (c.rightPressed) this.modal.right();
      if (c.grabPressed || c.flapPressed) this.modal.confirm();
      return;
    }
    if (this.modal instanceof LineagePanel) {
      // The book's second page: achievements.
      if (c.bookPressed) { this.modal.close(); this.modal = new AchievementsPanel(this, ACHIEVEMENTS, state.achievements, () => { this.modal = null; }); }
      else if (c.shelfPressed || c.grabPressed) this.modal.close();
      return;
    }
    if (this.modal instanceof AchievementsPanel) {
      if (c.leftPressed) this.modal.left();
      if (c.rightPressed || c.flapPressed) this.modal.right();
      if (c.bookPressed || c.shelfPressed || c.grabPressed) this.modal.close();
      return;
    }

    if (c.bookPressed && !this.shelfOpen) { this.openBook(); return; }
    if (this.shelfOpen) {
      if (c.leftPressed) this.shelfSel = (this.shelfSel + ITEMS.length - 1) % ITEMS.length;
      if (c.rightPressed) this.shelfSel = (this.shelfSel + 1) % ITEMS.length;
      if (c.leftPressed || c.rightPressed) this.refreshShelfPanel();
      if (c.shelfPressed || c.grabPressed) this.closeShelf();
      return;
    }
    if (c.shelfPressed) { this.openShelf(); return; }
    if (this.leaving) return;

    // Slow time (Grey band): the world runs at 0.3x, the crow keeps full speed.
    this.slowCd = Math.max(0, this.slowCd - dt);
    if (this.slowT > 0) {
      this.slowT = Math.max(0, this.slowT - dt);
      if (this.slowT === 0) this.slowCd = SLOW_TIME.cooldown;
    } else if (c.slowPressed && this.slowCd === 0) {
      const pw = this.power();
      if (pw === 'slow') { this.slowT = hatchling(state.crow.type).slowTime; sfx.slow(); }
      else if (pw === 'blast') this.blast();
      else if (pw === 'all') { this.blast(); this.slowT = hatchling(state.crow.type).slowTime; sfx.slow(); }
      else if (pw === 'shadow') this.shadowStep();
    }
    const wdt = this.slowT > 0 ? dt * SLOW_TIME.worldScale : dt;

    this.crow.update(dt, c, this.perches, this.zones);
    const r = this.region;

    // Exits and side walls
    if (this.crow.x < 0) {
      if (r.exits.left) return this.go(r.exits.left.to, r.exits.left.spawn);
      this.crow.x = 0; this.crow.vx = Math.max(0, this.crow.vx);
    }
    if (this.crow.x > r.width) {
      const ex = r.exits.right;
      // Leaving home flies straight to the frontier: the furthest region you have opened.
      if (ex && r.id === 'home') return this.go(this.frontier(), 'left');
      if (ex && this.opened(ex)) return this.go(ex.to, ex.spawn);
      if (ex?.blocked && !this.blockedShown) {
        this.blockedShown = true;
        const b = BANDS.find(x => x.id === ex.requires)!;
        this.toast(`${ex.blocked} (${bandSteps(b.id)} of ${b.steps})`); this.time.delayedCall(4000, () => (this.blockedShown = false)); }
      this.crow.x = r.width; this.crow.vx = Math.min(0, this.crow.vx);
    }

    // Hazards: a hit drops what you carry and knocks you down a level.
    for (const h of this.hazards) {
      h.update(wdt, this.crow);
      const hit = this.crow.invuln === 0 ? h.hits(this.crow.hitbox) : null;
      if (hit && ['greeneyed', 'resonant'].includes(state.crow.type) && !state.shieldUsed && this.crow.invuln === 0) {
        state.shieldUsed = true;
        this.crow.invuln = 1.5;
        this.cameras.main.flash(150, 90, 220, 120, false);
        this.toast('Your feathers turn the blow. (shield spent)', 1600);
        this.ach('shield');
      } else if (hit && this.crow.bump(hit.x)) {
        state.hitToday = true;
        this.loseSomething(Math.sign(this.crow.x - hit.x) * 40);
        this.cameras.main.shake(120, 0.006);
        sfx.hit();
      }
    }

    for (const p of this.pickups) p.update(wdt, this.perches);
    for (const a of this.animated) a(wdt);
    this.silverGlints(dt);
    this.applyFx();

    // Grab / drop / deposit
    const near = state.carried ? null : this.nearestPickup();
    this.grabHint.setVisible(!!near && !autoGrab());
    if (near) this.grabHint.setPosition(Math.round(near.x), Math.round(near.y) - 10);
    const onNest = !!this.nest && this.crow.perch === this.nest;
    // The murder greets you each time you land on the nest.
    if (onNest && !this.wasOnNest) this.elderCaws.forEach(c => c());
    this.wasOnNest = onNest;
    if (state.carried && onNest) this.deposit();
    // Back on the nest with daylight to spare: the day ends early and a new one begins.
    if (onNest && r.id === 'home' && state.dayT > 0 && !this.newDayQueued) {
      this.newDayQueued = true;
      this.time.delayedCall(1200, () => this.dusk(true));
    }
    else if (near && autoGrab()) this.grab(near);
    else if (c.grabPressed) {
      if (near) this.grab(near);
      else if (state.carried && !this.nest) this.dropCarried(this.crow.vx * 0.5);
    }

    // Day timer
    if (r.dayTimer) {
      // The albino's speed-up burns the day instead of slowing the world.
      const burn = this.slowT > 0 && state.crow.type === 'albino' ? dt * ALBINO_DAY_BURN : wdt;
      state.dayT = Math.min(1, state.dayT + burn / (r.dayLengthSec ?? hatchling(state.crow.type).dayLength));
      if (state.dayT >= 1 && ['goldensheen', 'resonant'].includes(state.crow.type) && !state.reviveUsed) {
        state.reviveUsed = true; state.dayT = 0.5; this.duskWarned = false;
        this.cameras.main.flash(400, 255, 220, 140, false);
        this.toast('The sun climbs back to noon for you.', 2500);
        this.ach('noon_again');
      }
      this.sky.setTint(skyColor(state.dayT));
      if (state.dayT >= 1) this.dusk();
      else if (state.dayT > 0.88 && !this.duskWarned) { this.duskWarned = true; this.toast('The light is going. Head home.'); }
    } else {
      this.sky.setTint(skyColor(Math.min(state.dayT, 0.5)));
    }

    const cam = this.cameras.main;
    cam.followOffset.x = Phaser.Math.Linear(cam.followOffset.x, -this.crow.facing * CAMERA.lookAhead, 0.05);
    // Caw (helpers come later; for now it is just the Crow's call).
    if (c.cawPressed) sfx.caw();
    this.achTimer += dt;
    if (this.achTimer > 1) { this.achTimer = 0; this.ach(); }
    this.autosave += dt;
    if (this.autosave > 15) { this.autosave = 0; saveGame(); }
    this.updateHud();
  }
}
