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
    // ?room=flighttest opens the step 1 test room.
    const room = new URLSearchParams(location.search).get('room') ?? 'home';
    this.scene.start('Level', { region: room });
  }
}
