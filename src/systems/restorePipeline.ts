import Phaser from 'phaser';

// Camera post-process: the world is drawn in full color, then desaturated.
// Each color band restores its own hue range, so filling a band brings back
// exactly that color (Grey band = the cool blues of stone and sky).
const frag = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform float uGrey;
uniform float uGreen;
uniform float uRed;
uniform float uGold;
uniform float uViolet;
uniform float uSilver;
uniform float uSlow;
uniform float uTime;
varying vec2 outTexCoord;

vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}

float band(float h, float center, float width) {
  float d = abs(fract(h - center + 0.5) - 0.5);
  return 1.0 - smoothstep(width * 0.5, width, d);
}

void main() {
  vec4 col = texture2D(uMainSampler, outTexCoord);
  float l = dot(col.rgb, vec3(0.299, 0.587, 0.114));
  float h = rgb2hsv(col.rgb).x;
  float w = uGrey * band(h, 0.60, 0.13)
          + uGreen * band(h, 0.33, 0.12)
          + uRed * band(h, 0.02, 0.08)
          + uGold * band(h, 0.12, 0.08)
          + uViolet * band(h, 0.80, 0.09);
  vec3 c = mix(vec3(l), col.rgb, clamp(w, 0.0, 1.0));

  // Silver highlights once the Grey band is full.
  // A soft diagonal sweep of light passes every few seconds.
  float pos = outTexCoord.x + outTexCoord.y * 0.5 - (fract(uTime * 0.22) * 2.4 - 0.4);
  float sweep = exp(-pos * pos * 40.0);
  c += vec3(0.035, 0.045, 0.07) * smoothstep(0.45, 0.85, l) * uSilver * (0.5 + 1.5 * sweep);

  // Slow time: cool, quiet, vignetted.
  vec2 d = outTexCoord - 0.5;
  c = mix(c, vec3(l) * vec3(0.86, 0.92, 1.08), uSlow * 0.55);
  c *= 1.0 - uSlow * 1.2 * dot(d, d);

  gl_FragColor = vec4(c, col.a);
}`;

export class RestorePipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  levels = { grey: 0, green: 0, red: 0, gold: 0, violet: 0 };
  silver = 0;
  slow = 0;

  constructor(game: Phaser.Game) {
    super({ game, name: 'Restore', fragShader: frag });
  }

  onPreRender() {
    this.set1f('uGrey', Math.sqrt(this.levels.grey));
    this.set1f('uGreen', Math.sqrt(this.levels.green));
    this.set1f('uRed', Math.sqrt(this.levels.red));
    this.set1f('uGold', Math.sqrt(this.levels.gold));
    this.set1f('uViolet', Math.sqrt(this.levels.violet));
    this.set1f('uSilver', this.silver);
    this.set1f('uSlow', this.slow);
    this.set1f('uTime', this.game.loop.time / 1000);
  }
}
