import Phaser from 'phaser';

// Pixel font (public/assets/font.png, drawn by tools/art/font.mjs).
export const FONT_CHARS = " !\"'(),-./0123456789:;<>?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz%+=&*#";

export function registerFont(scene: Phaser.Scene) {
  const cfg = {
    image: 'font', width: 6, height: 9, chars: FONT_CHARS, charsPerRow: 16,
    'offset.x': 0, 'offset.y': 0, 'spacing.x': 0, 'spacing.y': 0, lineSpacing: 0,
  } as unknown as Phaser.Types.GameObjects.BitmapText.RetroFontConfig;
  scene.cache.bitmapFont.add('pixel', Phaser.GameObjects.RetroFont.Parse(scene, cfg));
}

export interface TextOpts { color?: string; maxWidth?: number; center?: boolean; scale?: number; lineSpacing?: number }

/** Crisp pixel text. Unsupported characters are dropped rather than shown as boxes. */
export function txt(scene: Phaser.Scene, x: number, y: number, s: string, o: TextOpts = {}) {
  // RetroFont size is the glyph cell width (6), so this renders at exactly 1x (or a whole multiple).
  const t = scene.add.bitmapText(x, y, 'pixel', clean(s), 6 * (o.scale ?? 1));
  if (o.color) t.setTint(parseInt(o.color.replace('#', ''), 16));
  if (o.maxWidth) t.setMaxWidth(o.maxWidth);
  if (o.center) t.setCenterAlign();
  t.setLineSpacing(o.lineSpacing ?? 2);
  return t;
}

export const clean = (s: string) => [...s].filter(c => c === '\n' || FONT_CHARS.includes(c)).join('');
