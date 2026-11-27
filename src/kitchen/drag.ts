import { sfx } from '../engine/audio';

// Drag & drop for the kitchen close-ups. Items are matched to drop targets
// by bounding-box overlap; failed drops fly back home (wiggling first if
// the drop was a mistake, like the wrong ingredient).

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type DrawFn = (ctx: CanvasRenderingContext2D, cx: number, cy: number) => void;

export const boxAt = (cx: number, cy: number, w: number, h: number): Box => ({ x: cx - w / 2, y: cy - h / 2, w, h });

export const inBox = (x: number, y: number, b: Box) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;

export function overlapArea(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Index of the target the box overlaps most (null targets are skipped), or -1. */
export function bestTarget(box: Box, targets: (Box | null)[]): number {
  let best = -1;
  let bestArea = 0;
  targets.forEach((t, i) => {
    if (!t) return;
    const a = overlapArea(box, t);
    if (a > bestArea) {
      bestArea = a;
      best = i;
    }
  });
  return best;
}

const WIGGLE_TIME = 0.35;
const FLY_TIME = 0.18;

interface Flight {
  draw: DrawFn;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  t: number;
  wiggle: boolean;
  onDone?: () => void;
}

interface Held {
  draw: DrawFn;
  w: number;
  h: number;
  x: number; // item center
  y: number;
  dx: number; // finger → item center offset
  dy: number;
}

export class Dragger {
  held: Held | null = null;
  private flights: Flight[] = [];

  /** Pick up an item currently centered at (itemX, itemY) with the finger at (px, py). */
  grab(draw: DrawFn, w: number, h: number, itemX: number, itemY: number, px: number, py: number) {
    this.held = { draw, w, h, x: itemX, y: itemY, dx: itemX - px, dy: itemY - py };
  }

  move(px: number, py: number) {
    if (!this.held) return;
    this.held.x = px + this.held.dx;
    this.held.y = py + this.held.dy;
  }

  get box(): Box | null {
    const h = this.held;
    return h ? boxAt(h.x, h.y, h.w, h.h) : null;
  }

  /** Drop accepted: the scene now owns the item. */
  release() {
    sfx('ok');
    this.held = null;
  }

  /** Drop refused: fly back home, wiggling first if it was a mistake. */
  sendBack(homeX: number, homeY: number, wiggle: boolean, onDone?: () => void) {
    const h = this.held;
    if (!h) return;
    if (wiggle) sfx('error');
    this.flights.push({ draw: h.draw, x: h.x, y: h.y, homeX, homeY, t: 0, wiggle, onDone });
    this.held = null;
  }

  update(dt: number) {
    for (const f of this.flights) {
      f.t += dt;
      if (f.t >= (f.wiggle ? WIGGLE_TIME : 0) + FLY_TIME) f.onDone?.();
    }
    this.flights = this.flights.filter((f) => f.t < (f.wiggle ? WIGGLE_TIME : 0) + FLY_TIME);
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const f of this.flights) {
      const wiggleTime = f.wiggle ? WIGGLE_TIME : 0;
      if (f.t < wiggleTime) {
        const shake = Math.sin(f.t * 55) * 3 * (1 - f.t / wiggleTime);
        f.draw(ctx, Math.round(f.x + shake), Math.round(f.y));
      } else {
        const s = Math.min(1, (f.t - wiggleTime) / FLY_TIME);
        const e = 1 - (1 - s) * (1 - s); // ease out
        f.draw(ctx, Math.round(f.x + (f.homeX - f.x) * e), Math.round(f.y + (f.homeY - f.y) * e));
      }
    }
    if (this.held) this.held.draw(ctx, Math.round(this.held.x), Math.round(this.held.y));
  }
}

/** Distinguishes a tap from the start of a drag (finger moved > a few pixels). */
export class TapOrDrag<T> {
  private start: { x: number; y: number; what: T } | null = null;

  press(x: number, y: number, what: T) {
    this.start = { x, y, what };
  }

  /** Returns the pressed thing once the finger has moved enough to count as a drag. */
  dragged(x: number, y: number): T | null {
    if (!this.start || Math.hypot(x - this.start.x, y - this.start.y) < 4) return null;
    const what = this.start.what;
    this.start = null;
    return what;
  }

  /** Returns the pressed thing if the finger lifted without dragging (a tap). */
  tapped(): T | null {
    const what = this.start?.what ?? null;
    this.start = null;
    return what;
  }
}
