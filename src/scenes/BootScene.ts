import Phaser from 'phaser';
import { generateSprites, preloadArt } from '../systems/sprites';
import { firstCrow } from '../systems/lineage';
import { state } from '../systems/state';
import { registerFont } from '../systems/text';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    const bar = this.add.rectangle(110, 90, 0, 2, 0xffffff).setOrigin(0, 0.5);
    this.load.on('progress', (p: number) => { bar.width = 100 * p; });
    preloadArt(this);
  }
  create() {
    generateSprites(this);
    registerFont(this);
    if (!state.crow) state.crow = firstCrow();
    // ?room=flighttest opens a room directly (skips the title).
    const room = new URLSearchParams(location.search).get('room');
    if (room) this.scene.start('Level', { region: room });
    else this.scene.start('Title');
  }
}
