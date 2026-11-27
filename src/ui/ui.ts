/** Length in game pixels, for inline styles on the HTML overlay. */
export const gp = (n: number) => `calc(var(--px) * ${n})`;

/**
 * HTML overlay on top of the canvas: buttons and text in Google Sans.
 * Each scene adds its elements on enter; they're wiped on scene change.
 */
import { Hud } from './hud';
import { sfx } from '../engine/audio';

export class UI {
  /** The top bar (money, clock, view switch). Survives scene changes. */
  readonly hud: Hud;
  private readonly layer: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private toastTimer = 0;

  constructor(root: HTMLElement) {
    this.layer = document.createElement('div');
    this.layer.className = 'ui-scene';
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'ui-toast';
    root.append(this.layer, this.toastEl);
    this.hud = new Hud(root);
  }

  clear() {
    this.layer.replaceChildren();
  }

  button(label: string, className: string, onClick: () => void, parent: HTMLElement = this.layer): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `ui-btn ${className}`;
    b.textContent = label;
    // Keep button taps from also reaching the game (e.g. tap-to-walk).
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      sfx('click');
      onClick();
    });
    parent.append(b);
    return b;
  }

  /** A box that swallows taps (so they don't reach the game behind it). */
  panel(className: string): HTMLDivElement {
    const d = document.createElement('div');
    d.className = `ui-panel ${className}`;
    d.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.layer.append(d);
    return d;
  }

  text(className: string, content = '', x?: number, y?: number): HTMLDivElement {
    const d = document.createElement('div');
    d.className = `ui-text ${className}`;
    d.textContent = content;
    if (x !== undefined) d.style.left = gp(x);
    if (y !== undefined) d.style.top = gp(y);
    this.layer.append(d);
    return d;
  }

  /** Text that floats up from a game position and fades (e.g. "+$15"). */
  floatText(lines: string[], x: number, y: number) {
    const d = document.createElement('div');
    d.className = 'ui-float';
    d.style.left = gp(x);
    d.style.top = gp(y);
    lines.forEach((line, i) => {
      const span = document.createElement('span');
      span.textContent = line;
      if (i > 0) span.className = 'ui-float-small';
      d.append(span);
    });
    d.addEventListener('animationend', () => d.remove());
    this.layer.append(d);
  }

  /** A customer's speech: a small white pill that rises and fades. */
  speech(text: string, x: number, y: number) {
    const d = document.createElement('div');
    d.className = 'ui-speech';
    d.textContent = text;
    d.style.left = gp(x);
    d.style.top = gp(y);
    d.addEventListener('animationend', () => d.remove());
    this.layer.append(d);
  }

  /** Restart a short CSS "bump" animation on an element. */
  bump(el: HTMLElement) {
    el.classList.remove('bump');
    void el.offsetWidth; // reflow so the animation can replay
    el.classList.add('bump');
  }

  /** A toast for something that can't be done, with the error sound. */
  error(message: string) {
    sfx('error');
    this.toast(message);
  }

  toast(message: string) {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), 1600);
  }
}

/** Only touch the DOM when the text actually changes (called every frame). */
export function setText(el: HTMLElement, text: string) {
  if (el.textContent !== text) el.textContent = text;
}
