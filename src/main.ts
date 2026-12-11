import Phaser from 'phaser';
import { GAME_H, GAME_W } from './config';
import { BootScene } from './scenes/BootScene';
import { LevelScene } from './scenes/LevelScene';
import { TitleScene } from './scenes/TitleScene';
import { RestorePipeline } from './systems/restorePipeline';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.NO_CENTER },
  // Listen on the full-screen container so taps in the letterbox bars still count.
  input: { activePointers: 3, touch: { target: 'game' }, mouse: { target: 'game' } },
  scene: [BootScene, TitleScene, LevelScene],
  pipeline: { Restore: RestorePipeline } as any,
});

// Integer scaling with letterboxing (the #game flex container centers the canvas).
function fit() {
  const z = Math.max(1, Math.floor(Math.min(window.innerWidth / GAME_W, window.innerHeight / GAME_H)));
  game.scale.setZoom(z);
}
window.addEventListener('resize', fit);
fit();
if (import.meta.env.DEV) (window as any).__game = game;
