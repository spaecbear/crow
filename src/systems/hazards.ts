import Phaser from 'phaser';
import type { Perch } from './crow';

export interface Box { x: number; y: number; w: number; h: number }
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export interface Hazard {
  update(dt: number, crow: { x: number; y: number; perch: Perch | null }): void;
  hits(box: Box): { x: number } | null;
  /** Spark burst: returns true if this hazard was knocked out. */
  blast?(x: number, y: number, r: number): boolean;
}

/**
 * Patrols a rooftop. If the crow lands on the same roof it creeps closer,
 * crouches and wiggles, then pounces in an arc. A swipe sends it off to groom.
 */
export class Cat implements Hazard {
  private x: number;
  private yOff = 0;          // height above the roof while leaping (negative is up)
  private vx = 0;
  private vy = 0;
  private dir = 1;
  private rest = 0;
  private crouch = 0;
  private leaping = false;
  private walked = 0;
  private sprite: Phaser.GameObjects.Sprite;
  private gone = 0;          // seconds until a blasted cat slinks back
  private flung: { vx: number; vy: number; y: number } | null = null;

  constructor(scene: Phaser.Scene, private roof: Perch) {
    this.x = roof.x + roof.w / 2;
    this.sprite = scene.add.sprite(this.x, roof.y, 'cat', 0).setOrigin(0.5, 1).setDepth(45);
  }

  /** Red-eyed spark: knocks the cat off its roof; it slinks back later. */
  blast(fromX: number, fromY: number, radius: number) {
    if (this.gone > 0 || this.flung) return false;
    if (Phaser.Math.Distance.Between(fromX, fromY, this.x, this.roof.y + this.yOff - 4) > radius) return false;
    const away = Math.sign(this.x - fromX) || 1;
    this.flung = { vx: away * 140, vy: -150, y: this.roof.y + this.yOff };
    this.leaping = false; this.crouch = 0; this.yOff = 0;
    this.sprite.setFrame(4).setFlipX(away > 0);
    return true;
  }

  update(dt: number, crow: { x: number; y: number; perch: Perch | null }) {
    if (this.flung) {
      const f = this.flung;
      f.vy += 420 * dt; this.x += f.vx * dt; f.y += f.vy * dt;
      this.sprite.setPosition(Math.round(this.x), Math.round(f.y)).setAngle(this.sprite.angle + f.vx * dt * 4);
      if (f.y > this.roof.y + 260) { this.flung = null; this.gone = 12; this.sprite.setVisible(false).setAngle(0); }
      return;
    }
    if (this.gone > 0) {
      this.gone -= dt;
      if (this.gone > 0) return;
      this.x = this.roof.x + 8; this.dir = 1; this.rest = 1;
      this.sprite.setVisible(true).setAlpha(0);
      this.sprite.scene.tweens.add({ targets: this.sprite, alpha: 1, duration: 600 });
    }
    const min = this.roof.x + 8, max = this.roof.x + this.roof.w - 8;
    let frame = 0;
    if (this.leaping) {
      this.vy += 420 * dt;
      this.x += this.vx * dt;
      this.yOff += this.vy * dt;
      if (this.yOff >= 0) { this.yOff = 0; this.leaping = false; this.rest = Math.max(this.rest, 1.2); }
      frame = 4;
    } else if (this.crouch > 0) {
      this.crouch -= dt;
      frame = 3;
      // The wiggle before the leap.
      this.sprite.x = Math.round(this.x) + (Math.floor(this.crouch * 20) % 2);
      if (this.crouch <= 0) {
        this.leaping = true;
        this.vy = -110;
        this.vx = Phaser.Math.Clamp((crow.x - this.x) / 0.5, -100, 100);
        this.dir = Math.sign(this.vx) || this.dir;
      }
    } else {
      this.rest = Math.max(0, this.rest - dt);
      let speed = 18;
      const stalking = this.rest === 0 && crow.perch === this.roof;
      if (stalking) {
        this.dir = Math.sign(crow.x - this.x) || this.dir;
        speed = 30;
        if (Math.abs(crow.x - this.x) < 34) { this.crouch = 0.5; speed = 0; }
      } else if (this.rest > 0) {
        speed = 0;
      }
      this.x += this.dir * speed * dt;
      this.walked += speed * dt;
      frame = speed === 0 ? (this.crouch > 0 ? 3 : 2) : Math.floor(this.walked / 4) % 2;
    }
    if (this.x < min) { this.x = min; this.dir = 1; this.vx = Math.abs(this.vx) * 0.3; }
    if (this.x > max) { this.x = max; this.dir = -1; this.vx = -Math.abs(this.vx) * 0.3; }
    // The cat sprite faces left by default.
    this.sprite.setFrame(frame).setFlipX(this.dir > 0).setY(Math.round(this.roof.y + this.yOff));
    if (this.crouch <= 0) this.sprite.x = Math.round(this.x);
  }

  hits(box: Box) {
    if (this.rest > 0 || this.crouch > 0 || this.gone > 0 || this.flung) return null;
    const top = this.roof.y + this.yOff;
    if (!overlap(box, { x: this.x - 7, y: top - 8, w: 14, h: 8 })) return null;
    this.rest = 2.5; // sits and grooms after a swipe
    return { x: this.x };
  }
}

/** Cars drive along the street in both directions. */
export class CarLane implements Hazard {
  private cars: { s: Phaser.GameObjects.Image; dir: number; speed: number }[] = [];
  private timers = [1.5, 4];

  constructor(private scene: Phaser.Scene, private width: number, private groundY: number) {}

  /** A spark sends nearby cars spinning off the road. */
  blast(x: number, y: number, r: number) {
    let hit = false;
    for (const c of this.cars) {
      if (Math.hypot(x - c.s.x, y - (this.groundY - 4)) > r + 10) continue;
      hit = true;
      this.scene.tweens.add({ targets: c.s, y: c.s.y - 30, angle: 360 * c.dir, alpha: 0, duration: 500, onComplete: () => c.s.destroy() });
      c.speed = 0; (c as { gone?: boolean }).gone = true;
    }
    this.cars = this.cars.filter(c => !(c as { gone?: boolean }).gone);
    return hit;
  }

  private spawn(dir: number) {
    const x = dir > 0 ? -30 : this.width + 30;
    const s = this.scene.add.image(x, this.groundY + 7, 'car').setOrigin(0.5, 1).setDepth(44).setFlipX(dir > 0);
    this.cars.push({ s, dir, speed: Phaser.Math.Between(70, 100) });
  }

  update(dt: number) {
    for (let i = 0; i < 2; i++) {
      this.timers[i] -= dt;
      if (this.timers[i] <= 0) { this.spawn(i === 0 ? 1 : -1); this.timers[i] = Phaser.Math.FloatBetween(5, 10); }
    }
    for (const c of this.cars) c.s.x += c.dir * c.speed * dt;
    this.cars = this.cars.filter(c => {
      const gone = c.s.x < -40 || c.s.x > this.width + 40;
      if (gone) c.s.destroy();
      return !gone;
    });
  }

  hits(box: Box) {
    for (const c of this.cars) {
      if (overlap(box, { x: c.s.x - 12, y: this.groundY - 7, w: 24, h: 8 })) return { x: c.s.x };
    }
    return null;
  }
}

type CrowLike = { x: number; y: number; perch: Perch | null };

/** Wheatmoor: a farmer walks the field; a crow flying low and near gets a scythe swing. */
export class Farmer implements Hazard {
  private x: number; private dir = 1; private t = 0; private walked = 0;
  private phase: 'walk' | 'windup' | 'swing' | 'rest' | 'stunned' = 'walk';
  private s: Phaser.GameObjects.Sprite;
  constructor(scene: Phaser.Scene, private x1: number, private x2: number, private groundY: number) {
    this.x = (x1 + x2) / 2;
    // Feet sit on row 17 of the 24px frame.
    this.s = scene.add.sprite(this.x, groundY, 'farmer', 0).setOrigin(0.5, 1).setDepth(44);
  }
  blast(x: number, y: number, r: number) {
    if (this.phase === 'stunned' || Math.hypot(x - this.x, y - (this.groundY - 20)) > r + 10) return false;
    this.phase = 'stunned'; this.t = 6; this.dir = Math.sign(this.x - x) || 1;
    return true;
  }
  update(dt: number, crow: CrowLike) {
    this.t -= dt;
    if (this.phase === 'stunned') {
      // Knocked flat for a moment: sits back, then gets up and walks on.
      this.s.setFrame(0).setAngle(this.t > 5.6 ? -20 * Math.sign(this.dir) : 0).setAlpha(Math.floor(this.t * 6) % 2 ? 0.7 : 1);
      if (this.t <= 0) { this.phase = 'walk'; this.s.setAngle(0).setAlpha(1); }
      return;
    }
    const near = Math.abs(crow.x - this.x) < 48 && crow.y > this.groundY - 64;
    if (this.phase === 'walk') {
      this.x += this.dir * 20 * dt; this.walked += 10 * dt;
      if (this.x < this.x1) this.dir = 1; if (this.x > this.x2) this.dir = -1;
      if (near) { this.phase = 'windup'; this.t = 0.45; this.dir = Math.sign(crow.x - this.x) || this.dir; }
    } else if (this.t <= 0) {
      if (this.phase === 'windup') { this.phase = 'swing'; this.t = 0.3; }
      else if (this.phase === 'swing') { this.phase = 'rest'; this.t = 0.9; }
      else this.phase = 'walk';
    }
    const f = this.phase === 'walk' ? Math.floor(this.walked / 5) % 2 : this.phase === 'windup' ? 2 : this.phase === 'swing' ? 3 : 0;
    // Drawn facing left; flip to face right.
    this.s.setFrame(f).setFlipX(this.dir > 0).setPosition(Math.round(this.x), this.groundY);
  }
  hits(box: Box) {
    if (this.phase !== 'swing') return null;
    const reach = { x: this.dir > 0 ? this.x : this.x - 40, y: this.groundY - 36, w: 40, h: 36 };
    return overlap(box, reach) ? { x: this.x } : null;
  }
}

/** Emberwick: a chimney that every few seconds puffs, then throws a burst of hot sparks upward. */
export class Sparks implements Hazard {
  private t: number; private sparks: { s: Phaser.GameObjects.Image; vx: number; vy: number; life: number }[] = [];
  private warn: Phaser.GameObjects.Image | null = null;
  blast(x: number, y: number, r: number) {
    if (Math.hypot(x - this.x, y - this.y) > r + 6) return false;
    // Snuffed: the chimney stays quiet for a while and its sparks go out.
    this.t = Math.max(this.t, 8); this.warn?.destroy(); this.warn = null;
    this.sparks.forEach(p => p.s.destroy()); this.sparks = [];
    return true;
  }
  constructor(private scene: Phaser.Scene, private x: number, private y: number, private every = 5) {
    this.t = Phaser.Math.FloatBetween(1, every);
  }
  update(dt: number) {
    this.t -= dt;
    if (this.t < 0.8 && !this.warn) {
      // The tell: a dark puff of smoke before the burst.
      this.warn = this.scene.add.image(this.x, this.y - 4, 'smoke').setTint(0x2a2020).setDepth(46);
      this.scene.tweens.add({ targets: this.warn, y: this.y - 14, alpha: 0, scale: 1.8, duration: 800 });
    }
    if (this.t <= 0) {
      this.t = this.every; this.warn?.destroy(); this.warn = null;
      for (let i = 0; i < 7; i++) {
        const s = this.scene.add.image(this.x, this.y - 2, 'spark').setDepth(47).setBlendMode(Phaser.BlendModes.ADD);
        this.sparks.push({ s, vx: Phaser.Math.Between(-30, 30), vy: Phaser.Math.Between(-150, -100), life: 1.4 });
      }
    }
    for (const p of this.sparks) {
      p.vy += 120 * dt; p.life -= dt;
      p.s.x += p.vx * dt; p.s.y += p.vy * dt; p.s.setAlpha(Math.min(1, p.life * 2));
      if (p.life <= 0) p.s.destroy();
    }
    this.sparks = this.sparks.filter(p => p.life > 0);
  }
  hits(box: Box) {
    for (const p of this.sparks) if (p.life > 0.3 && overlap(box, { x: p.s.x - 2, y: p.s.y - 2, w: 4, h: 4 })) return { x: p.s.x };
    return null;
  }
}

/** Greywell: a loose slate on a roof edge rattles when the crow passes below, then drops. */
export class Slate implements Hazard {
  private s: Phaser.GameObjects.Image; private state: 'idle' | 'shake' | 'fall' | 'gone' = 'idle';
  private t = 0; private vy = 0;
  blast(x: number, y: number, r: number) {
    if (this.state === 'gone' || Math.hypot(x - this.s.x, y - this.s.y) > r) return false;
    this.state = 'gone'; this.t = 10; this.s.setVisible(false);
    return true;
  }
  constructor(scene: Phaser.Scene, private x: number, private y: number, private groundY: number) {
    this.s = scene.add.image(x, y, 'slate').setDepth(46);
  }
  update(dt: number, crow: CrowLike) {
    this.t -= dt;
    if (this.state === 'idle' && crow.y > this.y + 6 && Math.abs(crow.x - this.x) < 26) { this.state = 'shake'; this.t = 0.6; }
    else if (this.state === 'shake') { this.s.x = this.x + (Math.floor(this.t * 30) % 2); if (this.t <= 0) { this.state = 'fall'; this.vy = 0; this.s.x = this.x; } }
    else if (this.state === 'fall') {
      this.vy += 400 * dt; this.s.y += this.vy * dt; this.s.angle += 200 * dt;
      if (this.s.y > this.groundY) { this.state = 'gone'; this.t = 6; this.s.setVisible(false); }
    } else if (this.state === 'gone' && this.t <= 0) {
      this.state = 'idle'; this.s.setPosition(this.x, this.y).setAngle(0).setVisible(true).setAlpha(0);
      this.s.scene.tweens.add({ targets: this.s, alpha: 1, duration: 500 });
    }
  }
  hits(box: Box) {
    if (this.state !== 'fall') return null;
    return overlap(box, { x: this.s.x - 4, y: this.s.y - 2, w: 8, h: 4 }) ? { x: this.s.x } : null;
  }
}

/** Duskmere: an owl on a high perch swoops at a crow that comes close, then flies back. */
export class Owl implements Hazard {
  private x: number; private y: number; private vx = 0; private vy = 0; private t = 0;
  private phase: 'sit' | 'swoop' | 'return' = 'sit';
  private s: Phaser.GameObjects.Sprite;
  blast(x: number, y: number, r: number) {
    if (Math.hypot(x - this.x, y - this.y) > r + 6) return false;
    // Startled back to its perch, where it stays put for a while.
    this.x = this.hx; this.y = this.hy; this.phase = 'sit'; this.t = 8;
    return true;
  }
  constructor(scene: Phaser.Scene, private hx: number, private hy: number) {
    this.x = hx; this.y = hy;
    this.s = scene.add.sprite(hx, hy, 'owl', 0).setOrigin(0.5, 1).setDepth(46);
  }
  update(dt: number, crow: CrowLike) {
    this.t -= dt;
    if (this.phase === 'sit') {
      const d = Phaser.Math.Distance.Between(crow.x, crow.y, this.x, this.y);
      if (d < 70 && this.t <= 0) {
        this.phase = 'swoop'; this.t = 0.9;
        const k = 1 / 0.6; this.vx = (crow.x - this.x) * k; this.vy = (crow.y - this.y) * k + 30;
      }
    } else if (this.phase === 'swoop') {
      this.x += this.vx * dt; this.y += this.vy * dt; this.vy -= 60 * dt;
      if (this.t <= 0) this.phase = 'return';
    } else {
      const dx = this.hx - this.x, dy = this.hy - this.y, d = Math.hypot(dx, dy);
      if (d < 3) { this.x = this.hx; this.y = this.hy; this.phase = 'sit'; this.t = 2.5; }
      else { this.x += dx / d * 80 * dt; this.y += dy / d * 80 * dt; }
    }
    this.s.setFrame(this.phase === 'sit' ? 0 : 1).setPosition(Math.round(this.x), Math.round(this.y))
      .setFlipX((this.phase === 'return' ? this.hx - this.x : this.vx) > 0);
  }
  hits(box: Box) {
    if (this.phase !== 'swoop') return null;
    if (!overlap(box, { x: this.x - 6, y: this.y - 9, w: 12, h: 8 })) return null;
    this.phase = 'return';
    return { x: this.x };
  }
}
