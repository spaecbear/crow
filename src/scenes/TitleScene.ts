import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import { makeCrowView } from '../systems/crow';
import { firstCrow, hatchling, lookFor } from '../systems/lineage';
import { clearSave, hasSave, loadGame } from '../systems/save';
import { sfx } from '../systems/sfx';
import { SEASONS, state } from '../systems/state';

const FONT = { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: 4 };

export class TitleScene extends Phaser.Scene {
  private options: { label: string; run: () => void }[] = [];
  private texts: Phaser.GameObjects.Text[] = [];
  private sel = 0;
  private confirmNew = false;
  private info!: Phaser.GameObjects.Text;

  constructor() { super('Title'); }

  create() {
    this.confirmNew = false;
    this.cameras.main.setBackgroundColor('#4a4c56');
    const g = this.add.graphics();
    // Dusky hills and the home tree in silhouette.
    g.fillStyle(0x5a5c66).fillRect(0, 110, GAME_W, 70);
    g.fillStyle(0x3e4048);
    for (let i = 0; i < 8; i++) g.fillCircle(i * 50, 190, 50 + (i * 17) % 20);
    g.fillStyle(0x2a2a30).fillRect(240, 40, 10, 140);
    g.fillCircle(245, 40, 30).fillCircle(222, 58, 22).fillCircle(268, 52, 24);
    g.fillRect(205, 104, 40, 3);
    const saved = hasSave();
    if (saved) loadGame();
    const crow = makeCrowView(this, lookFor(saved ? state.crow : { type: 'common', mutation: null })).container;
    crow.setPosition(222, 104);
    (crow.list as Phaser.GameObjects.Sprite[]).forEach(s => s.setFlipX(true));

    this.add.text(30, 46, 'The Crow', { ...FONT, fontSize: '24px' }).setShadow(2, 2, '#000', 0);
    this.add.text(32, 76, 'carry what is left', { ...FONT, color: '#b8b4ac' });
    this.info = this.add.text(32, GAME_H - 14, '', { ...FONT, color: '#8a8690' });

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
      const t = this.add.text(32, 100 + i * 14, o.label, FONT).setInteractive({ useHandCursor: true });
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
  }

  private refresh() {
    this.texts.forEach((t, i) => t.setText(`${i === this.sel ? '> ' : '  '}${this.options[i].label}`).setColor(i === this.sel ? '#ffffff' : '#a8a4ac'));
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
    Object.assign(state, { shelf: [], carried: null, dayT: 0, day: 1, season: 1, lineage: [], clutch: null, crow: firstCrow(), pendingToast: null });
    this.start();
  }

  private start() {
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Level', { region: 'home' }));
  }
}
