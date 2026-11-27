/** Length in game pixels, for inline styles on the HTML overlay. */
export const gp = (n: number) => `calc(var(--px) * ${n})`;

/**
 * HTML overlay on top of the canvas: buttons and text in Google Sans.
 * Each scene adds its elements on enter; they're wiped on scene change.
 */
export class UI {
  private readonly layer: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private toastTimer = 0;

  constructor(root: HTMLElement) {
    this.layer = document.createElement('div');
    this.layer.className = 'ui-scene';
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'ui-toast';
    root.append(this.layer, this.toastEl);
  }

  clear() {
    this.layer.replaceChildren();
  }

  button(label: string, className: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `ui-btn ${className}`;
    b.textContent = label;
    // Keep button taps from also reaching the game (e.g. tap-to-walk).
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
    this.layer.append(b);
    return b;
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
