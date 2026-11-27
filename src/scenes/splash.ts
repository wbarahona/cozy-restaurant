import type { Scene } from '../engine/scene';
import { VIEW_W, VIEW_H } from '../engine/screen';
import type { UI } from '../ui/ui';
import { musicPlaying, setMusic, setSfx, sound, unlockAudio } from '../engine/audio';
import { C, disc, rect } from '../kitchen/draw';
import { drawBuilding, LOT } from '../street/draw';
import { PLAYER } from '../street/layout';
import { makeChefFrames } from '../entities/chefSprites';

const SKY = ['#2b2a5c', '#4b3a78', '#8a4f86', '#d06a6a', '#f29a5c', '#ffc46b'];

/** Title screen: a sunset over your glorieta. Tap to start (this also unlocks sound). */
export class SplashScene implements Scene {
  private readonly ui: UI;
  private readonly start: () => void;
  private readonly name: string;
  private time = 0;
  private chef = makeChefFrames().down;
  private started = false;

  constructor(ui: UI, name: string, start: () => void) {
    this.ui = ui;
    this.name = name;
    this.start = start;
  }

  enter() {
    this.ui.text('splash-title', 'Glorieta Catracha');
    this.ui.text('splash-sub', `${this.name} · 27 Calle, San Pedro Sula`);
    this.ui.text('splash-tap', 'Tocá para empezar');
    const music = this.ui.button('', 'btn-chip splash-toggle splash-music', () => {
      // Browsers need a tap before playing sound: this tap starts the music.
      setMusic(!musicPlaying());
      setTimeout(label, 100);
    });
    const fx = this.ui.button('', 'btn-chip splash-toggle splash-sfx', () => {
      setSfx(!sound.sfx);
      label();
    });
    const label = () => {
      music.textContent = musicPlaying() ? 'Música: sí' : sound.music ? 'Activar música' : 'Música: no';
      fx.textContent = `Efectos: ${sound.sfx ? 'sí' : 'no'}`;
    };
    label();
  }

  update(dt: number) {
    this.time += dt;
  }

  render(ctx: CanvasRenderingContext2D) {
    // Sunset sky in pixel bands, with the sun going down.
    const band = Math.ceil(170 / SKY.length);
    SKY.forEach((c, i) => rect(ctx, 0, i * band, VIEW_W, band, c));
    disc(ctx, 120, 160, 16, '#ffe08a');
    for (let i = 0; i < 18; i++) {
      if (Math.sin(this.time * 2 + i) > 0) rect(ctx, (i * 47) % VIEW_W, 10 + ((i * 29) % 90), 1, 1, C.white);
    }
    // Ground, pavement and your glorieta.
    rect(ctx, 0, 170, VIEW_W, VIEW_H - 170, '#7ab35a');
    rect(ctx, 0, 236, VIEW_W, 10, '#d6cfc2');
    rect(ctx, 0, 246, VIEW_W, 40, '#4a4f54');
    for (let x = 4; x < VIEW_W; x += 14) rect(ctx, x, 265, 8, 2, '#f4d03f');
    // The building, drawn at double size: kitchen behind, dining hall in front.
    ctx.save();
    ctx.translate(VIEW_W / 2 - LOT, 44);
    ctx.scale(2, 2);
    drawBuilding(ctx, 0, 0, { col: 0, row: 0, owner: PLAYER, kind: 'kitchen' }, { up: false, down: true, left: false, right: false });
    drawBuilding(ctx, 0, LOT, { col: 0, row: 1, owner: PLAYER, kind: 'messhall' }, { up: true, down: false, left: false, right: false });
    ctx.restore();
    // The chef out front, bobbing.
    const bob = Math.round(Math.abs(Math.sin(this.time * 3)) * 2);
    ctx.save();
    ctx.translate(VIEW_W / 2 + 34, 214 - bob);
    ctx.scale(2, 2);
    ctx.drawImage(this.chef[0], 0, 0);
    ctx.restore();
  }

  /** Tap anywhere to begin. */
  down() {
    if (this.started) return;
    this.started = true;
    unlockAudio();
    this.start();
  }
  move() {}
  up() {}
}
