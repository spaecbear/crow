import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import { makeCrowView } from '../systems/crow';
import { firstCrow, hatchling, lookFor } from '../systems/lineage';
import { clearSave, hasSave, loadGame } from '../systems/save';
import { sfx } from '../systems/sfx';
import { BANDS, bandLevel, SEASONS, state } from '../systems/state';
import { RestorePipeline } from '../systems/restorePipeline';
import { txt } from '../systems/text';


export class TitleScene extends Phaser.Scene {
  private options: { label: string; run: () => void }[] = [];
  private texts: Phaser.GameObjects.BitmapText[] = [];
  private sel = 0;
  private confirmNew = false;
  private info!: Phaser.GameObjects.BitmapText;

  constructor() { super('Title'); }

  create() {
    this.confirmNew = false;
    // Dusk over the home tree, drawn from the game's own art.
    this.add.image(0, 0, 'sky').setOrigin(0).setTint(0x6a5c84);
    this.add.tileSprite(0, 60, GAME_W, 90, 'bg-far').setOrigin(0).setTint(0x8a7aa0);
    this.add.tileSprite(0, 122, GAME_W, 64, 'bg-hills').setOrigin(0).setTint(0x6a6a88);
    this.add.tileSprite(0, 150, GAME_W, 40, 'bg-near-hills').setOrigin(0).setTint(0x4a4a64);
    this.add.tileSprite(238, 40, 14, 140, 'bark').setOrigin(0).setTint(0x8a7a90);
    this.add.tileSprite(205, 104, 33, 4, 'branch').setOrigin(0).setTint(0x8a7a90);
    this.add.image(220, 66, 'leaves-a').setTint(0x6a7090);
    this.add.image(266, 52, 'leaves-a').setFlipX(true).setTint(0x6a7090);
    this.add.image(246, 34, 'leaves-big').setTint(0x6a7090);
    const saved = hasSave();
    if (saved) loadGame();
    const crow = makeCrowView(this, lookFor(saved ? state.crow : { type: 'common', mutation: null })).container;
    crow.setPosition(222, 105);
    (crow.list as Phaser.GameObjects.Sprite[]).forEach(s => s.setFlipX(true));

    txt(this, 30, 38, 'The Crow', { scale: 3 });
    txt(this, 32, 72, 'carry what is left', { color: '#b8b4ac' });
    this.info = txt(this, 32, GAME_H - 16, '', { color: '#8a8690' });

    if (saved) {
      const h = hatchling(state.crow.type);
      this.info.setText(`${state.crow.name}, ${h.name.toLowerCase()}. ${SEASONS[(state.season - 1) % 4]}. Generation ${state.crow.gen}.`);
      this.options = [
        { label: 'Continue', run: () => this.start() },
        { label: 'New lineage', run: () => this.newGame() },
      ];
    } else {
      this.options = [{ label: 'Begin', run: () => this.newGame(true) }];
    }
    this.texts = this.options.map((o, i) => {
      const t = txt(this, 32, 100 + i * 14, o.label).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { sfx.unlock(); if (this.sel === i || this.sys.game.device.input.touch) { this.sel = i; this.choose(); } else { this.sel = i; this.refresh(); } });
      return t;
    });
    this.refresh();

    const kb = this.input.keyboard!;
    kb.on('keydown', (e: KeyboardEvent) => {
      sfx.unlock();
      if (['ArrowUp', 'KeyW'].includes(e.code)) { this.sel = (this.sel + this.options.length - 1) % this.options.length; this.refresh(); }
      else if (['ArrowDown', 'KeyS'].includes(e.code)) { this.sel = (this.sel + 1) % this.options.length; this.refresh(); }
      else if (['Space', 'Enter', 'KeyE'].includes(e.code)) this.choose();
    });
    this.cameras.main.fadeIn(400);
    this.applyColor();
  }

  /** The title shows the world as your lineage has restored it: grey at first. */
  private applyColor() {
    if (this.renderer.type !== Phaser.WEBGL) return;
    const cam = this.cameras.main;
    cam.resetPostPipeline();
    cam.setPostPipeline('Restore');
    const fx = cam.getPostPipeline('Restore') as RestorePipeline;
    for (const b of BANDS) fx.levels[b.id] = bandLevel(b.id);
    fx.silver = bandLevel('grey') >= 1 ? 1 : 0;
    fx.slow = 0;
  }

  private refresh() {
    this.texts.forEach((t, i) => t.setText(`${i === this.sel ? '> ' : '  '}${this.options[i].label}`).setTint(i === this.sel ? 0xffffff : 0xa8a4ac));
  }

  private choose() { sfx.select(); this.options[this.sel].run(); }

  private newGame(skipConfirm = false) {
    if (!skipConfirm && !this.confirmNew) {
      this.confirmNew = true;
      this.options[1].label = 'New lineage (again to confirm)';
      this.info.setText('Your nest, shelf and lineage will be forgotten.');
      this.refresh();
      return;
    }
    clearSave();
    Object.assign(state, { shelf: [], carried: null, dayT: 0, day: 1, season: 1, lineage: [], clutch: null, crow: firstCrow(), pendingToast: null, points: 0, bag: [], revealed: [], achievements: state.achievements ?? [] });
    this.start();
  }

  private start() {
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Level', { region: 'home' }));
  }
}
