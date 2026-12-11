import Phaser from 'phaser';

// Unified desktop + touch controls.
// Desktop: Space/W flap (hold = glide), A/D or arrows steer, E grab, Shift slow, Q caw.
// Touch: right half tap/hold = flap/glide, left-thumb drag = steer, on-screen buttons.
export class Controls {
  steer = 0;               // -1..1
  flapHeld = false;
  flapPressed = false;     // true for one frame
  grabPressed = false;
  slowPressed = false;
  cawPressed = false;

  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private steerPointer: Phaser.Input.Pointer | null = null;
  private steerOrigin = new Phaser.Math.Vector2();
  private flapPointers = new Set<number>();
  private touchFlapEdge = false;
  private touchGrab = false;
  private touchSlow = false;
  private touchCaw = false;
  private buttonPointers = new Set<number>();
  readonly stick: Phaser.GameObjects.Container;
  private knob: Phaser.GameObjects.Arc;
  usingTouch = false;

  constructor(private scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = kb.addKeys('SPACE,W,UP,A,D,LEFT,RIGHT,E,SHIFT,Q') as Record<string, Phaser.Input.Keyboard.Key>;
    scene.input.addPointer(2);

    const base = scene.add.circle(0, 0, 16, 0xffffff, 0.12).setStrokeStyle(1, 0xffffff, 0.3);
    this.knob = scene.add.circle(0, 0, 6, 0xffffff, 0.35);
    this.stick = scene.add.container(0, 0, [base, this.knob]).setScrollFactor(0).setDepth(1000).setVisible(false);

    const onDown = (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch) return;
      this.usingTouch = true;
      if (this.buttonPointers.has(p.id)) return;
      if (p.x < scene.scale.gameSize.width / 2) {
        if (!this.steerPointer) {
          this.steerPointer = p;
          this.steerOrigin.set(p.x, p.y);
          this.stick.setPosition(p.x, p.y).setVisible(true);
          this.knob.setPosition(0, 0);
        }
      } else {
        this.flapPointers.add(p.id);
        this.touchFlapEdge = true;
      }
    };
    // 'outside' fires for touches in the letterbox bars around the canvas.
    scene.input.on('pointerdown', onDown);
    scene.input.on('pointerdownoutside', onDown);
    const release = (p: Phaser.Input.Pointer) => {
      this.buttonPointers.delete(p.id);
      this.flapPointers.delete(p.id);
      if (this.steerPointer && this.steerPointer.id === p.id) {
        this.steerPointer = null;
        this.stick.setVisible(false);
      }
    };
    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
  }

  /** Register an on-screen button so its touches don't count as flap/steer. */
  bindButton(obj: Phaser.GameObjects.GameObject, action: 'grab' | 'slow' | 'caw') {
    obj.setInteractive();
    obj.on('pointerdown', (p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      this.buttonPointers.add(p.id);
      this.flapPointers.delete(p.id);
      this.touchFlapEdge = false;
      if (action === 'grab') this.touchGrab = true;
      if (action === 'slow') this.touchSlow = true;
      if (action === 'caw') this.touchCaw = true;
      ev.stopPropagation();
    });
  }

  update() {
    const k = this.keys;
    const J = Phaser.Input.Keyboard.JustDown;
    let s = 0;
    if (k.A.isDown || k.LEFT.isDown) s -= 1;
    if (k.D.isDown || k.RIGHT.isDown) s += 1;

    if (this.steerPointer) {
      const dx = this.steerPointer.x - this.steerOrigin.x;
      const clamped = Phaser.Math.Clamp(dx, -16, 16);
      this.knob.setPosition(clamped, 0);
      if (Math.abs(dx) > 3) s = Phaser.Math.Clamp(dx / 14, -1, 1);
    }
    this.steer = s;

    const keyFlapDown = J(k.SPACE) || J(k.W) || J(k.UP);
    this.flapPressed = keyFlapDown || this.touchFlapEdge;
    this.flapHeld = k.SPACE.isDown || k.W.isDown || k.UP.isDown || this.flapPointers.size > 0;
    this.grabPressed = J(k.E) || this.touchGrab;
    this.slowPressed = J(k.SHIFT) || this.touchSlow;
    this.cawPressed = J(k.Q) || this.touchCaw;

    this.touchFlapEdge = this.touchGrab = this.touchSlow = this.touchCaw = false;
  }
}
