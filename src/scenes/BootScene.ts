import Phaser from 'phaser';
import { generateSprites } from '../systems/sprites';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    generateSprites(this);
    this.scene.start('FlightTest');
  }
}
