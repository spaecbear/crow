import Phaser from 'phaser';
import type { Perch } from './crow';

export interface Box { x: number; y: number; w: number; h: number }
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export interface Hazard {
  update(dt: number, crow: { x: number; y: number; perch: Perch | null }): void;
  hits(box: Box): { x: number } | null;
}

/** Patrols a rooftop. Hurries toward the crow if it lands on the same roof. */
export class Cat implements Hazard {
  private x: number;
  private dir = 1;
  private rest = 0;
  private sprite: Phaser.GameObjects.Sprite;
  private walked = 0;

  constructor(scene: Phaser.Scene, private roof: Perch) {
    this.x = roof.x + roof.w / 2;
    this.sprite = scene.add.sprite(this.x, roof.y, 'cat', 0).setOrigin(0.5, 1).setDepth(45);
  }

  update(dt: number, crow: { x: number; y: number; perch: Perch | null }) {
    this.rest = Math.max(0, this.rest - dt);
    const min = this.roof.x + 8, max = this.roof.x + this.roof.w - 8;
    let speed = 18;
    const stalking = this.rest === 0 && crow.perch === this.roof;
    if (stalking) {
      this.dir = Math.sign(crow.x - this.x) || this.dir;
      speed = 62;
    } else if (this.rest > 0) {
      speed = 0;
    }
    this.x += this.dir * speed * dt;
    this.walked += speed * dt;
    this.sprite.setFrame(speed === 0 ? 2 : Math.floor(this.walked / 4) % 2);
    if (this.x < min) { this.x = min; this.dir = 1; }
    if (this.x > max) { this.x = max; this.dir = -1; }
    // The cat sprite faces left by default.
    this.sprite.setPosition(Math.round(this.x), this.roof.y).setFlipX(this.dir > 0);
  }

  hits(box: Box) {
    if (this.rest > 0) return null;
    if (!overlap(box, { x: this.x - 6, y: this.roof.y - 8, w: 12, h: 8 })) return null;
    this.rest = 2.5; // sits and grooms after a swipe
    return { x: this.x };
  }
}

/** Cars drive along the street in both directions. */
export class CarLane implements Hazard {
  private cars: { s: Phaser.GameObjects.Image; dir: number; speed: number }[] = [];
  private timers = [1.5, 4];

  constructor(private scene: Phaser.Scene, private width: number, private groundY: number) {}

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
