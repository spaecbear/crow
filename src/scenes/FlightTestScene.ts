import Phaser from 'phaser';
import { CAMERA, FLIGHT, GAME_H, GAME_W } from '../config';
import { Crow, Perch, Zone } from '../systems/crow';
import { Controls } from '../systems/input';

const ROOM_W = GAME_W * 3;
const ROOM_H = GAME_H * 2;
const GROUND_Y = ROOM_H - 12;

// Step 1 test room: branches, wires, rooftops, a chimney updraft and a gust.
export class FlightTestScene extends Phaser.Scene {
  private crow!: Crow;
  private controls!: Controls;
  private perches: Perch[] = [];
  private zones: Zone[] = [];
  private staminaBar!: Phaser.GameObjects.Rectangle;
  private debug!: Phaser.GameObjects.Text;
  private showDebug = true;
  private smoke: { s: Phaser.GameObjects.Rectangle; z: Zone }[] = [];
  private gustLines: { s: Phaser.GameObjects.Rectangle; z: Zone }[] = [];

  constructor() { super('FlightTest'); }

  create() {
    this.perches = []; this.zones = [];
    this.cameras.main.setBackgroundColor('#9aa0a8');
    this.cameras.main.setBounds(0, 0, ROOM_W, ROOM_H);
    this.drawParallax();

    // Ground
    this.addPerch({ x: 0, y: GROUND_Y, w: ROOM_W, kind: 'ground' });
    // Home-ish tree on the left
    this.tree(60, GROUND_Y, 200, [[-30, 150, 40], [10, 110, 44], [-26, 70, 36], [6, 30, 30]]);
    // Wires between poles
    this.pole(230, GROUND_Y, 120); this.pole(400, GROUND_Y, 120);
    this.addPerch({ x: 230, y: GROUND_Y - 112, w: 170, kind: 'wire' });
    this.addPerch({ x: 230, y: GROUND_Y - 96, w: 170, kind: 'wire' });
    // Rooftops with chimney updraft
    this.house(470, GROUND_Y, 110, 80);
    this.house(600, GROUND_Y, 90, 130, true);
    this.house(780, GROUND_Y, 140, 60);
    // High perch only reachable via updraft
    this.addPerch({ x: 660, y: 40, w: 40, kind: 'branch' });
    this.lanternHook(870, 120);
    // Gust zone blowing left above the far houses
    this.addZone({ x: 760, y: 140, w: 180, h: 80, type: 'gust', dir: -1 });
    // Small tree in the middle
    this.tree(330, GROUND_Y, 70, [[-20, 50, 30], [8, 28, 26]]);

    this.controls = new Controls(this);
    this.crow = new Crow(this, 50, GROUND_Y - 150, { body: 0xffffff, eyes: 0xffffff, tips: null, sheen: 0x55556a });
    this.crow.update(0, this.controls, this.perches, this.zones);
    this.cameras.main.startFollow(this.crow.view, true, CAMERA.lerp, CAMERA.lerp, 0, 10);
    this.cameras.main.roundPixels = true;

    this.buildHud();
    this.input.keyboard!.on('keydown-BACKTICK', () => this.toggleDebug());
    this.input.keyboard!.on('keydown-F1', () => this.toggleDebug());
    this.input.keyboard!.on('keydown-R', () => this.scene.restart());
  }

  private toggleDebug() { this.showDebug = !this.showDebug; this.debug.setVisible(this.showDebug); }

  private addPerch(p: Perch) {
    this.perches.push(p);
    if (p.kind === 'wire') this.add.rectangle(p.x + p.w / 2, p.y + 0.5, p.w, 1, 0x2e2a28).setDepth(11);
  }
  private addZone(z: Zone) {
    this.zones.push(z);
    const list = z.type === 'updraft' ? this.smoke : this.gustLines;
    const n = z.type === 'updraft' ? 10 : 8;
    for (let i = 0; i < n; i++) {
      const s = z.type === 'updraft'
        ? this.add.rectangle(z.x + Math.random() * z.w, z.y + Math.random() * z.h, 3, 3, 0xe6e6e6, 0.5)
        : this.add.rectangle(z.x + Math.random() * z.w, z.y + Math.random() * z.h, 10, 1, 0xffffff, 0.45);
      s.setDepth(40);
      list.push({ s, z });
    }
  }

  private tree(x: number, gy: number, h: number, branches: [number, number, number][]) {
    this.add.rectangle(x, gy - h / 2, 8, h, 0x4a4440).setDepth(10);
    this.add.circle(x, gy - h, 22, 0x6a6e6a).setDepth(9);
    for (const [dx, up, w] of branches) {
      const bx = dx < 0 ? x - w : x;
      const y = gy - up;
      this.add.rectangle(bx + w / 2, y + 1.5, w, 3, 0x5a504a).setDepth(11);
      this.addPerch({ x: bx, y, w, kind: 'branch' });
    }
  }

  private pole(x: number, gy: number, h: number) {
    this.add.rectangle(x, gy - h / 2, 4, h, 0x3e3a36).setDepth(10);
  }

  private house(x: number, gy: number, w: number, h: number, chimney = false) {
    this.add.rectangle(x + w / 2, gy - h / 2, w, h, 0x77726c).setDepth(10);
    for (let wx = x + 12; wx < x + w - 10; wx += 22)
      for (let wy = gy - h + 14; wy < gy - 14; wy += 24)
        this.add.rectangle(wx, wy, 8, 10, 0x55524e).setDepth(11);
    this.add.rectangle(x + w / 2, gy - h - 3, w + 8, 6, 0x4e4844).setDepth(11);
    this.addPerch({ x: x - 4, y: gy - h - 6, w: w + 8, kind: 'roof' });
    if (chimney) {
      const cx = x + w - 20;
      this.add.rectangle(cx, gy - h - 14, 10, 16, 0x5c5450).setDepth(11);
      this.addPerch({ x: cx - 5, y: gy - h - 22, w: 10, kind: 'roof' });
      this.addZone({ x: cx - 12, y: 20, w: 24, h: gy - h - 46, type: 'updraft' });
    }
  }

  private lanternHook(x: number, y: number) {
    this.add.rectangle(x, y, 2, 10, 0x3a3634).setDepth(11);
    this.add.rectangle(x + 6, y - 5, 14, 2, 0x3a3634).setDepth(11);
    this.addPerch({ x: x, y: y - 6, w: 14, kind: 'branch' });
  }

  private drawParallax() {
    const far = this.add.graphics().setScrollFactor(0.2, 0.3).setDepth(1);
    far.fillStyle(0xb8bcc2);
    for (let i = 0; i < 12; i++) far.fillTriangle(i * 90 - 40, ROOM_H, i * 90 + 30, ROOM_H - 140 - (i % 3) * 20, i * 90 + 100, ROOM_H);
    const mid = this.add.graphics().setScrollFactor(0.45, 0.6).setDepth(2);
    mid.fillStyle(0xa4a8ae);
    for (let i = 0; i < 20; i++) mid.fillRect(i * 60, ROOM_H - 70 - (i * 37 % 40), 44, 120);
    const near = this.add.graphics().setScrollFactor(0.75, 0.85).setDepth(3);
    near.fillStyle(0x8e9298);
    for (let i = 0; i < 26; i++) near.fillCircle(i * 45, ROOM_H - 10, 20 + (i * 13 % 12));
  }

  private buildHud() {
    this.add.rectangle(6, 6, 52, 6, 0x000000, 0.5).setOrigin(0).setScrollFactor(0).setDepth(900);
    this.staminaBar = this.add.rectangle(7, 7, 50, 4, 0xf2f2f2).setOrigin(0).setScrollFactor(0).setDepth(901);
    this.debug = this.add.text(6, 16, '', { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: 4 })
      .setScrollFactor(0).setDepth(900).setShadow(1, 1, '#000', 0);

    // Touch buttons (grab/slow are placeholders until step 2/3).
    const mkBtn = (x: number, label: string, action: 'grab' | 'slow' | 'caw') => {
      const c = this.add.circle(x, GAME_H - 18, 11, 0xffffff, 0.15).setStrokeStyle(1, 0xffffff, 0.4).setScrollFactor(0).setDepth(950);
      this.add.text(x, GAME_H - 18, label, { fontFamily: 'monospace', fontSize: '8px', color: '#fff', resolution: 4 }).setOrigin(0.5).setScrollFactor(0).setDepth(951);
      this.controls.bindButton(c, action);
      return c;
    };
    const btns = [mkBtn(GAME_W - 62, 'E', 'grab'), mkBtn(GAME_W - 38, 'S', 'slow'), mkBtn(GAME_W - 14, 'Q', 'caw')];
    const showTouch = this.sys.game.device.input.touch;
    btns.forEach(b => b.setVisible(showTouch));
    this.children.list.filter(o => o instanceof Phaser.GameObjects.Text && ['E', 'S', 'Q'].includes((o as Phaser.GameObjects.Text).text))
      .forEach(t => (t as Phaser.GameObjects.Text).setVisible(showTouch));

    this.add.text(GAME_W / 2, GAME_H - 6, 'Flight test  R reset  ` debug', { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: 4 })
      .setOrigin(0.5, 1).setScrollFactor(0).setDepth(900).setAlpha(0.6);
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(deltaMs / 1000, 1 / 30);
    this.controls.update();
    this.crow.update(dt, this.controls, this.perches, this.zones);
    if (this.controls.cawPressed) this.cameras.main.shake(80, 0.004);

    // Camera look-ahead
    const cam = this.cameras.main;
    cam.followOffset.x = Phaser.Math.Linear(cam.followOffset.x, -this.crow.facing * CAMERA.lookAhead, 0.05);

    // HUD
    const s = this.crow.stamina / FLIGHT.staminaMax;
    this.staminaBar.width = 50 * s;
    this.staminaBar.fillColor = s < FLIGHT.flapStaminaCost / FLIGHT.staminaMax ? 0xd06050 : 0xf2f2f2;
    if (this.showDebug) {
      const c = this.crow;
      const state = c.perch ? `perched (${c.perch.kind})` : c.inUpdraft ? 'updraft' : c.gliding ? 'gliding' : 'flying';
      this.debug.setText(`${state}\nvx ${c.vx.toFixed(0)} vy ${c.vy.toFixed(0)}\nfps ${this.game.loop.actualFps.toFixed(0)}`);
    }

    // Ambient zone particles
    for (const { s, z } of this.smoke) {
      s.y -= 40 * dt; s.x += Math.sin(s.y * 0.1) * 0.3;
      if (s.y < z.y) { s.y = z.y + z.h; s.x = z.x + Math.random() * z.w; }
    }
    for (const { s, z } of this.gustLines) {
      s.x += (z.dir ?? 1) * 90 * dt;
      if (s.x < z.x) s.x = z.x + z.w;
      if (s.x > z.x + z.w) s.x = z.x;
    }
  }
}
