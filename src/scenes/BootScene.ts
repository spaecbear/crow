import Phaser from 'phaser';
import { generateSprites, generateWorldSprites } from '../systems/sprites';
import { firstCrow } from '../systems/lineage';
import { state } from '../systems/state';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    generateSprites(this);
    generateWorldSprites(this);
    if (!state.crow) state.crow = firstCrow();
    // ?room=flighttest opens a room directly (skips the title).
    const room = new URLSearchParams(location.search).get('room');
    if (room) this.scene.start('Level', { region: room });
    else this.scene.start('Title');
  }
}
