import Phaser from 'phaser';

// Unified desktop + touch controls.
// Desktop: Space/W flap (hold = glide), A/D or arrows steer, E grab, Shift slow, Q caw.
// Touch: right half tap/hold = flap/glide, left-thumb drag = steer, on-screen buttons.
// Keys held right now, tracked on the window so they survive scene changes
// (a new scene's Phaser keys start up even while a finger is still down).
const held = new Set<number>();
window.addEventListener('keydown', e => held.add(e.keyCode));
window.addEventListener('keyup', e => held.delete(e.keyCode));
window.addEventListener('blur', () => held.clear());
const isHeld = (k: Phaser.Input.Keyboard.Key) => k.isDown || held.has(k.keyCode);

export class Controls {
  steer = 0;               // -1..1
  flapHeld = false;
  flapPressed = false;     // true for one frame
  grabPressed = false;
  slowPressed = false;
  cawPressed = false;
  shelfPressed = false;
  bookPressed = false;
  downPressed = false;      // drop through the perch you stand on
  private swipeDown = false;
  leftPressed = false;
  rightPressed = false;

  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  /** Key presses seen since last update (Phaser's JustDown drops taps shorter than a frame). */
  private pressed = new Set<string>();
  private steerPointer: Phaser.Input.Pointer | null = null;
  private steerOrigin = new Phaser.Math.Vector2();
  private flapPointers = new Set<number>();
  private touchFlapEdge = false;
  private touchGrab = false;
  private touchSlow = false;
  private touchCaw = false;
  private touchShelf = false;
  private touchBook = false;
  private touchDown = false;
  private buttonPointers = new Set<number>();
  readonly stick: Phaser.GameObjects.Container;
  private knob: Phaser.GameObjects.Arc;
  usingTouch = false;

  constructor(private scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    kb.addCapture('TAB,SPACE');
    this.keys = kb.addKeys('SPACE,W,UP,A,D,LEFT,RIGHT,E,SHIFT,Q,T,TAB,L,S,DOWN') as Record<string, Phaser.Input.Keyboard.Key>;
    const names = new Map(Object.entries(this.keys).map(([n, k]) => [k.keyCode, n]));
    kb.on('keydown', (e: KeyboardEvent) => {
      const n = names.get(e.keyCode);
      if (n && !e.repeat) this.pressed.add(n);
    });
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
        // A second finger on the right half is the two-finger tap for slow time.
        if (this.flapPointers.size > 0) this.touchSlow = true;
        else this.touchFlapEdge = true;
        this.flapPointers.add(p.id);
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
  bindButton(obj: Phaser.GameObjects.GameObject, action: 'grab' | 'slow' | 'caw' | 'shelf' | 'book') {
    obj.setInteractive();
    obj.on('pointerdown', (p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      this.buttonPointers.add(p.id);
      this.flapPointers.delete(p.id);
      this.touchFlapEdge = false;
      if (action === 'grab') this.touchGrab = true;
      if (action === 'slow') this.touchSlow = true;
      if (action === 'caw') this.touchCaw = true;
      if (action === 'shelf') this.touchShelf = true;
      if (action === 'book') this.touchBook = true;
      ev.stopPropagation();
    });
  }

  update() {
    const k = this.keys;
    const J = (key: Phaser.Input.Keyboard.Key) => this.pressed.has(Object.keys(this.keys).find(n => this.keys[n] === key)!);
    let s = 0;
    if (isHeld(k.A) || isHeld(k.LEFT)) s -= 1;
    if (isHeld(k.D) || isHeld(k.RIGHT)) s += 1;

    if (this.steerPointer) {
      const dx = this.steerPointer.x - this.steerOrigin.x;
      const clamped = Phaser.Math.Clamp(dx, -16, 16);
      this.knob.setPosition(clamped, 0);
      if (Math.abs(dx) > 3) s = Phaser.Math.Clamp(dx / 14, -1, 1);
      // A downward swipe of the steering thumb drops through the perch.
      const dy = this.steerPointer.y - this.steerOrigin.y;
      if (dy > 14 && !this.swipeDown) { this.swipeDown = true; this.touchDown = true; }
      if (dy < 6) this.swipeDown = false;
    }
    this.steer = s;

    const keyFlapDown = J(k.SPACE) || J(k.W) || J(k.UP);
    this.flapPressed = keyFlapDown || this.touchFlapEdge;
    this.flapHeld = isHeld(k.SPACE) || isHeld(k.W) || isHeld(k.UP) || this.flapPointers.size > 0;
    this.grabPressed = J(k.E) || this.touchGrab;
    this.slowPressed = J(k.SHIFT) || this.touchSlow;
    this.cawPressed = J(k.Q) || this.touchCaw;
    this.shelfPressed = J(k.T) || J(k.TAB) || this.touchShelf;
    this.bookPressed = J(k.L) || this.touchBook;
    this.downPressed = J(k.S) || J(k.DOWN) || this.touchDown;
    this.leftPressed = J(k.A) || J(k.LEFT);
    this.rightPressed = J(k.D) || J(k.RIGHT);

    this.touchFlapEdge = this.touchGrab = this.touchSlow = this.touchCaw = this.touchShelf = this.touchBook = this.touchDown = false;
    this.pressed.clear();
  }
}
