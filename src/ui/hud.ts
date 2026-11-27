import { lps } from './format';
// The top bar: money, day + time, and a button to switch views.
// It lives outside the scene layer, so it stays put across screen changes.
import { C, disc, rect } from '../kitchen/draw';
import { makeSprite } from '../gfx/pixelart';

/** Lempira coin (13x13): profile facing left, feathered headdress. */
export const LEMPIRA_COIN = [
  '....ooooo....',
  '..ooyyyyyoo..',
  '.oyyyybFbyyo.',
  '.oyyybbbFblo.',
  'oyyyybbbbbylo',
  'oyyybbbbbbyyo',
  'oyybbbbbbbyyo',
  'oyyybbbbbyyyo',
  'oyyyybbbbyyyo',
  '.oyyyybbbyyo.',
  '.oyyybbbbbyo.',
  '..ooyyyyyoo..',
  '....ooooo....',
];
let coin: HTMLCanvasElement | null = null;
const lempiraCoin = () =>
  (coin ??= makeSprite('lempira', LEMPIRA_COIN, { o: '#3b2a20', y: '#e0a82e', l: '#f6d37a', b: '#8a5a1c', F: '#c8553d' }));
import { VIEW_W } from '../engine/screen';

export const HUD_H = 20;

export interface HudButton {
  label: string;
  action: () => void;
}

export class Hud {
  private readonly money: HTMLDivElement;
  private readonly clock: HTMLDivElement;
  private readonly button: HTMLButtonElement;
  private action: (() => void) | null = null;

  constructor(root: HTMLElement) {
    const bar = document.createElement('div');
    bar.className = 'hud';
    this.money = document.createElement('div');
    this.money.className = 'hud-money';
    this.clock = document.createElement('div');
    this.clock.className = 'hud-clock';
    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.className = 'ui-btn hud-btn';
    this.button.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.button.addEventListener('click', (e) => {
      e.stopPropagation();
      this.action?.();
    });
    bar.append(this.money, this.clock, this.button);
    this.bar = bar;
    root.append(bar);
  }

  private bar!: HTMLDivElement;

  /** Show or hide the whole top bar (hidden on the title screen). */
  show(visible: boolean) {
    this.bar.hidden = !visible;
  }

  /** The view-switching button for the current screen (hidden if none). */
  setButton(b: HudButton | undefined) {
    this.button.hidden = !b;
    this.button.textContent = b?.label ?? '';
    this.action = b?.action ?? null;
  }

  update(money: number, day: number, time: string) {
    const m = lps(money);
    if (this.money.textContent !== m) this.money.textContent = m;
    const c = `Día ${day} · ${time}`;
    if (this.clock.textContent !== c) this.clock.textContent = c;
  }

  bumpMoney() {
    this.money.classList.remove('bump');
    void this.money.offsetWidth;
    this.money.classList.add('bump');
  }

  /** The bar's pixel-art background, coin and sun/moon icon (drawn on the canvas). */
  draw(ctx: CanvasRenderingContext2D, night: boolean) {
    rect(ctx, 0, 0, VIEW_W, HUD_H, C.woodDark);
    rect(ctx, 0, HUD_H, VIEW_W, 1, C.outline);
    ctx.drawImage(lempiraCoin(), 2, 4);
    if (night) {
      // Crescent moon.
      disc(ctx, 59, 10, 5, '#f2ecd0');
      disc(ctx, 62, 8, 4, C.woodDark);
    } else {
      for (const [dx, dy] of [[0, -6], [0, 6], [-6, 0], [6, 0], [-4, -4], [4, 4], [-4, 4], [4, -4]]) {
        rect(ctx, 59 + dx, 10 + dy, 1, 1, '#ffd75e');
      }
      disc(ctx, 59, 10, 3, '#ffd75e');
    }
  }
}
