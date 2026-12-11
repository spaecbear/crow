import Phaser from 'phaser';
import { FLIGHT, ZONES } from '../config';
import { Controls } from './input';

export type PerchKind = 'branch' | 'wire' | 'roof' | 'ground' | 'nest';
export interface Perch { x: number; y: number; w: number; kind: PerchKind }
export interface Zone { x: number; y: number; w: number; h: number; type: 'updraft' | 'gust'; dir?: number }

export interface CrowLook {
  body: number; eyes: number; tips: number | null; sheen: number | null;
  patch?: boolean; crest?: boolean;
  rainbow?: boolean; // Resonant crow: wings cycle through the spectrum
}

/** Builds the layered crow sprite. Layers: body, eyes, feather tips, sheen, then mutations. */
export function makeCrowView(scene: Phaser.Scene, look: CrowLook, frame = 3) {
  const mk = (key: string) => scene.add.sprite(0, -8, key, frame);
  const layers = [
    mk('crow-body').setTint(look.body),
    mk('crow-eyes').setTint(look.eyes),
    mk('crow-tips').setTint(look.tips ?? 0).setVisible(look.tips !== null),
    mk('crow-sheen').setTint(look.sheen ?? 0).setVisible(look.sheen !== null),
    mk('crow-patch').setTint(0xf4f4f0).setVisible(!!look.patch),
    mk('crow-crest').setTint(look.body).setVisible(!!look.crest),
  ];
  const container = scene.add.container(0, 0, layers);
  if (look.rainbow) {
    // Feather tips and sheen cycle through the spectrum, a third of the wheel apart,
    // with a gradient across the wing so the colours ripple as they go.
    const [, , tips, sheen] = layers;
    tips.setVisible(true); sheen.setVisible(true);
    const hue = (h: number) => Phaser.Display.Color.HSVToRGB(((h % 1) + 1) % 1, 0.75, 1).color as number;
    const tick = (time: number) => {
      const t = time / 1600;
      tips.setTint(hue(t), hue(t + 0.12), hue(t + 0.06), hue(t + 0.18));
      sheen.setTint(hue(t + 0.33), hue(t + 0.45), hue(t + 0.39), hue(t + 0.51));
    };
    tick(scene.time.now);
    scene.events.on('update', tick);
    container.once('destroy', () => scene.events.off('update', tick));
  }
  return { layers, container };
}

// The crow's position is its feet (bottom-center of the sprite).
export class Crow {
  x: number; y: number;
  vx = 0; vy = 0;
  facing = 1;
  stamina = FLIGHT.staminaMax;
  perch: Perch | null = null;
  gliding = false;
  inUpdraft = false;
  private coyote = 0;
  private flapCd = 0;
  private flapAnim = 0;
  private lastPerch: Perch | null = null;
  private ignorePerch: Perch | null = null;
  private ignoreTimer = 0;
  invuln = 0;
  onFlap: (() => void) | null = null;
  /** Set by the scene: world bounds the crow is kept inside (exits are handled by the scene). */
  bounds = { top: 8, bottom: 10000 };

  readonly view: Phaser.GameObjects.Container;
  private layers: Phaser.GameObjects.Sprite[];

  constructor(scene: Phaser.Scene, x: number, y: number, look: CrowLook) {
    this.x = x; this.y = y;
    const v = makeCrowView(scene, look);
    this.layers = v.layers;
    this.view = v.container.setPosition(x, y).setDepth(50);
  }

  update(dt: number, c: Controls, perches: Perch[], zones: Zone[]) {
    this.flapCd = Math.max(0, this.flapCd - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.ignoreTimer = Math.max(0, this.ignoreTimer - dt);
    if (this.ignoreTimer === 0) this.ignorePerch = null;
    this.invuln = Math.max(0, this.invuln - dt);
    if (c.steer !== 0) this.facing = Math.sign(c.steer);

    if (this.perch) this.updatePerched(dt, c);
    else this.updateAir(dt, c, perches, zones);

    if (this.y < this.bounds.top) { this.y = this.bounds.top; this.vy = Math.max(this.vy, 0); }
    this.view.setPosition(Math.round(this.x), Math.round(this.y));
    this.view.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0 ? 0.35 : 1);
    this.animate(dt);
  }

  private updatePerched(dt: number, c: Controls) {
    const p = this.perch!;
    this.stamina = Math.min(FLIGHT.staminaMax, this.stamina + FLIGHT.staminaRefillPerch * dt);
    this.vy = 0;
    this.vx = c.steer * FLIGHT.perchWalkSpeed;
    this.x += this.vx * dt;
    this.y = p.y;

    if (c.flapPressed) {
      this.takeoff(FLIGHT.takeoffImpulse);
      return;
    }
    // Down: hop off and fall through this perch (never through the ground).
    if (c.downPressed && p.kind !== 'ground') {
      this.leavePerch();
      this.ignoreTimer = 0.3;
      this.vy = 30;
      return;
    }
    // Walked off the end: start falling with coyote time.
    if (this.x < p.x - 2 || this.x > p.x + p.w + 2) {
      this.leavePerch();
      this.coyote = FLIGHT.coyoteTime;
    }
  }

  private takeoff(impulse: number) {
    this.leavePerch();
    this.vy = -impulse;
    this.vx += this.facing * FLIGHT.flapForwardBoost;
    this.flapCd = FLIGHT.flapCooldown;
    this.flapAnim = 0.25; this.onFlap?.();
  }

  /** Shadow step: jump to x at the same height; leaves any perch and keeps flying. */
  shadowTo(x: number) {
    if (this.perch) this.leavePerch();
    this.x = x;
    this.vy = Math.min(this.vy, 0);
    this.coyote = FLIGHT.coyoteTime;
  }

  private leavePerch() {
    this.lastPerch = this.perch;
    this.ignorePerch = this.perch;
    this.ignoreTimer = 0.15;
    this.perch = null;
  }

  private updateAir(dt: number, c: Controls, perches: Perch[], zones: Zone[]) {
    // Flap
    if (c.flapPressed && this.flapCd === 0) {
      if (this.coyote > 0) {
        this.coyote = 0;
        this.vy = -FLIGHT.takeoffImpulse;
        this.flapCd = FLIGHT.flapCooldown;
        this.flapAnim = 0.25; this.onFlap?.();
      } else if (this.stamina >= FLIGHT.flapStaminaCost) {
        this.stamina -= FLIGHT.flapStaminaCost;
        this.vy = Math.min(this.vy, 0) - FLIGHT.flapImpulse * (this.vy > 0 ? 1 : 0.6);
        this.vy = Math.max(this.vy, -FLIGHT.flapImpulse * 1.15);
        this.vx += this.facing * FLIGHT.flapForwardBoost;
        this.flapCd = FLIGHT.flapCooldown;
        this.flapAnim = 0.25; this.onFlap?.();
      }
    }

    // Glide: holding flap while descending.
    this.gliding = c.flapHeld && this.vy >= 0 && this.flapAnim <= 0.1;

    // Vertical
    if (this.gliding) {
      if (this.vy > FLIGHT.glideFallSpeed) this.vy = Math.max(FLIGHT.glideFallSpeed, this.vy - FLIGHT.glideGravity * 2 * dt);
      else this.vy = Math.min(FLIGHT.glideFallSpeed, this.vy + FLIGHT.glideGravity * dt);
    } else {
      this.vy = Math.min(FLIGHT.maxFallSpeed, this.vy + FLIGHT.gravity * dt);
    }

    // Horizontal
    if (c.steer !== 0) {
      this.vx += c.steer * FLIGHT.airAccel * dt;
    } else if (this.gliding) {
      const target = this.facing * FLIGHT.glideDrift;
      this.vx = approach(this.vx, target, FLIGHT.glideDriftAccel * dt);
    } else {
      this.vx = approach(this.vx, 0, FLIGHT.airDrag * dt);
    }
    this.vx = Phaser.Math.Clamp(this.vx, -FLIGHT.airMaxSpeed, FLIGHT.airMaxSpeed);

    // Zones
    this.inUpdraft = false;
    for (const z of zones) {
      if (this.x < z.x || this.x > z.x + z.w || this.y - 6 < z.y || this.y - 6 > z.y + z.h) continue;
      if (z.type === 'updraft') {
        this.inUpdraft = true;
        this.vy = Math.max(-ZONES.updraftMaxRise, this.vy - ZONES.updraftAccel * dt);
      } else {
        this.vx += (z.dir ?? 1) * ZONES.gustAccel * dt;
      }
    }

    const prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Landing: release flap over a perch (ground always catches you).
    if (this.vy >= 0) {
      for (const p of perches) {
        if (p === this.ignorePerch && p.kind !== 'ground') continue; // the ground always catches you
        if (c.flapHeld && p.kind !== 'ground') continue;
        if (this.x < p.x - FLIGHT.perchSnapSide || this.x > p.x + p.w + FLIGHT.perchSnapSide) continue;
        const crossed = prevY <= p.y + 1 && this.y >= p.y;
        const near = this.y <= p.y && this.y >= p.y - FLIGHT.perchSnapAbove && this.vy < FLIGHT.glideFallSpeed * 2.5 && !c.flapHeld;
        if (crossed || near) {
          this.land(p);
          break;
        }
      }
    }
    // Backstop: never below the world floor, whatever happened above.
    if (this.y > this.bounds.bottom) {
      const floor = perches.find(p => p.kind === 'ground' && this.x >= p.x && this.x <= p.x + p.w);
      if (floor) this.land(floor); else { this.y = this.bounds.bottom; this.vy = 0; }
    }
    this.flapAnim = Math.max(0, this.flapAnim - dt);
  }

  private land(p: Perch) {
    this.perch = p;
    this.y = p.y;
    this.x = Phaser.Math.Clamp(this.x, p.x, p.x + p.w);
    this.vy = 0;
    this.vx = 0;
    this.gliding = false;
    this.landAnim = 0.14;
  }

  /** Cozy hit: knock the crow down a level. Used by hazards in later steps. */
  bump(fromX: number) {
    if (this.invuln > 0) return false;
    if (this.perch) this.leavePerch();
    this.ignoreTimer = 0.35; // fall past the perch we were on
    const away = Math.sign(this.x - fromX) || -this.facing;
    this.vy = 70;
    this.vx = away * 90;
    this.invuln = 1.5;
    this.flapCd = 0.3;
    return true;
  }

  /** Teleport and perch (used for scene entry). */
  placeOn(p: Perch | null, x: number, y: number) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.perch = null; this.ignorePerch = null;
    if (p) this.land(p);
  }

  get hitbox() { return { x: this.x - 5, y: this.y - 11, w: 10, h: 9 }; }

  private animTimer = 0;
  private landAnim = 0;
  private blinkIn = 3;
  // Frames: 0-2 flap cycle, 3 perched, 4 glide, 5-6 walk, 7 landing flare, 8 blink.
  private animate(dt: number) {
    let frame = 3;
    this.landAnim = Math.max(0, this.landAnim - dt);
    if (!this.perch) {
      if (this.flapAnim > 0) {
        this.animTimer += dt;
        frame = [0, 1, 2, 1][Math.floor(this.animTimer / 0.05) % 4];
      } else if (this.gliding || this.inUpdraft) {
        frame = 4;
      } else {
        frame = this.vy < 0 ? 0 : 2;
      }
    } else if (this.landAnim > 0) {
      frame = 7;
    } else if (this.vx !== 0) {
      this.animTimer += dt;
      frame = Math.floor(this.animTimer / 0.1) % 2 ? 6 : 5;
    } else {
      this.animTimer = 0;
      this.blinkIn -= dt;
      if (this.blinkIn < 0) { frame = 8; if (this.blinkIn < -0.12) this.blinkIn = 2.5 + Math.random() * 3; }
    }
    for (const l of this.layers) { l.setFrame(frame); l.setFlipX(this.facing < 0); }
  }

  get lastPerchRef() { return this.lastPerch; }
}

function approach(v: number, target: number, step: number) {
  return v < target ? Math.min(target, v + step) : Math.max(target, v - step);
}
