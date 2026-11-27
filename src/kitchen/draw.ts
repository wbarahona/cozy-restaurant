// Pixel-art drawing for the kitchen close-ups. These are drawn with
// rectangles (not string grids) because they're bigger, change colour
// while cooking, and come in several sizes.
import { BURN_TIME, SIDE_TIME, type Layer, type Patty } from './model';

type Ctx = CanvasRenderingContext2D;

export const C = {
  outline: '#3b2a20',
  bun: '#e0a458',
  bunLight: '#f0c27a',
  bunDark: '#c27f3a',
  sesame: '#fff3d6',
  meat: '#7a4122',
  meatLight: '#9a5a32',
  burnt: '#2b1d17',
  burntLight: '#3d2a20',
  cheese: '#f4c542',
  lettuce: '#6abe4f',
  lettuceDark: '#4a9a3a',
  tomato: '#e0473c',
  tomatoDark: '#9c2a22',
  sauce: '#c8302a',
  white: '#f7f5f0',
  whiteShade: '#d6d2c8',
  panRim: '#1e2023',
  pan: '#3a3f44',
  panInner: '#2f3337',
  grateDark: '#2c2f33',
  grate: '#4a4f54',
  steel: '#8d969b',
  steelLight: '#c9d1d4',
  flameA: '#f6a13a',
  flameB: '#ffd75e',
  wood: '#9a6a40',
  woodLight: '#b9844f',
  woodDark: '#6e4528',
  wall: '#f7f4ee',
  grout: '#e2ddd2',
  alarmRed: '#ff3b30',
  check: '#5cb85c',
};

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Filled pixel circle. */
export function disc(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color;
  cx = Math.round(cx);
  cy = Math.round(cy);
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}

/** Filled pixel ellipse. */
export function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  cx = Math.round(cx);
  cy = Math.round(cy);
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.round(rx * Math.sqrt(1 - (dy / ry) ** 2));
    ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}

/** Rectangle with a 1px outline and clipped corners (pixel "rounded" box). */
export function pill(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, outline = C.outline) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = outline;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}

// ---------- Cooking colours ----------

const RAW = [232, 130, 138];
const DONE = [156, 88, 52];
const DARK = [104, 58, 34];
const mix = (a: number[], b: number[], t: number) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;

/** Pink → brown while cooking, darker while overcooking, black once burnt. */
export function cookColor(seconds: number): string {
  if (seconds >= BURN_TIME) return C.burnt;
  if (seconds < SIDE_TIME) return mix(RAW, DONE, seconds / SIDE_TIME);
  return mix(DONE, DARK, (seconds - SIDE_TIME) / (BURN_TIME - SIDE_TIME));
}

// ---------- Stove pieces (seen from above) ----------

export const PAN_R = 19;
export const BURNER_R = 22;

export function drawBurner(ctx: Ctx, cx: number, cy: number, lit: boolean, time: number) {
  disc(ctx, cx, cy, BURNER_R, C.outline);
  disc(ctx, cx, cy, BURNER_R - 1, C.grateDark);
  disc(ctx, cx, cy, 17, C.grate);
  disc(ctx, cx, cy, 15, C.grateDark);
  disc(ctx, cx, cy, 10, C.grate);
  disc(ctx, cx, cy, 8, C.grateDark);
  if (!lit) return;
  // Flickering ring of flames peeking out around the pan.
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const flick = (Math.sin(time * 18 + i * 1.7) + 1) / 2;
    const r = 19 + Math.round(flick * 3);
    rect(ctx, cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1, 2, 2, flick > 0.5 ? C.flameB : C.flameA);
  }
}

export function drawPan(ctx: Ctx, cx: number, cy: number) {
  pill(ctx, cx + PAN_R - 4, cy - 3, 16, 6, C.woodDark); // handle
  disc(ctx, cx, cy, PAN_R, C.panRim);
  disc(ctx, cx, cy, PAN_R - 1, C.pan);
  disc(ctx, cx, cy, PAN_R - 4, C.panInner);
}

const RAW_PATTY: Patty = { down: 0, cook: [0, 0] };

/** Patty seen from above: the rim shows the side on the heat, the middle the side facing up. */
export function drawPattyTop(ctx: Ctx, cx: number, cy: number, p: Patty = RAW_PATTY) {
  const up = p.down === 0 ? 1 : 0;
  disc(ctx, cx, cy, 12, C.outline);
  disc(ctx, cx, cy, 11, cookColor(p.cook[p.down]));
  disc(ctx, cx, cy, 7, cookColor(p.cook[up]));
  ctx.globalAlpha = 0.18;
  for (const [dx, dy] of [[-4, -3], [2, -5], [5, 1], [-2, 3], [1, 6], [-6, 2]]) {
    rect(ctx, cx + dx, cy + dy, 1, 1, C.outline);
  }
  ctx.globalAlpha = 1;
}

/** Little green check mark (patty ready to pull). */
export function drawCheck(ctx: Ctx, cx: number, cy: number) {
  const pts = [[-3, 0], [-2, 1], [-1, 2], [0, 1], [1, 0], [2, -1], [3, -2]];
  for (const [dx, dy] of pts) rect(ctx, cx + dx - 1, cy + dy - 1, 3, 3, C.outline);
  for (const [dx, dy] of pts) rect(ctx, cx + dx, cy + dy, 1, 1, C.check);
}

// ---------- Burger layers (seen from the side) ----------

const SHAPE: Record<Layer, [ratio: number, min: number]> = {
  bottomBun: [0.16, 4],
  patty: [0.14, 3],
  cheese: [0.06, 2],
  lettuce: [0.07, 2],
  tomato: [0.07, 2],
  sauce: [0.04, 1],
  topBun: [0.3, 5],
};

/** Height of a layer drawn `w` wide. `thick` > 1 makes chunkier icons. */
export const layerHeight = (layer: Layer, w: number, thick = 1) =>
  Math.max(SHAPE[layer][1], Math.round(w * SHAPE[layer][0] * thick));

/** Draws one layer centered on cx, sitting on `bottom`. Returns its height. */
export function drawLayer(ctx: Ctx, layer: Layer, cx: number, bottom: number, w: number, opts: { burnt?: boolean; thick?: number } = {}): number {
  const h = layerHeight(layer, w, opts.thick);
  const x = Math.round(cx - w / 2);
  const top = bottom - h;

  switch (layer) {
    case 'bottomBun':
      pill(ctx, x, top, w, h, C.bun);
      rect(ctx, x + 1, top + 1, w - 2, 1, C.bunLight);
      rect(ctx, x + 1, bottom - 2, w - 2, 1, C.bunDark);
      break;
    case 'patty':
      pill(ctx, x - 1, top, w + 2, h, opts.burnt ? C.burnt : C.meat);
      rect(ctx, x + 1, top + 1, w - 2, 1, opts.burnt ? C.burntLight : C.meatLight);
      break;
    case 'cheese':
      rect(ctx, x - 2, top, w + 4, h, C.cheese);
      rect(ctx, x + Math.round(w * 0.2), bottom, 2, 2, C.cheese); // drips
      rect(ctx, x + Math.round(w * 0.72), bottom, 2, 3, C.cheese);
      break;
    case 'lettuce':
      rect(ctx, x - 2, top, w + 4, h, C.lettuce);
      for (let i = 0; i < w + 4; i += 4) rect(ctx, x - 2 + i, top - 1, 2, 1, C.lettuce);
      rect(ctx, x - 2, bottom - 1, w + 4, 1, C.lettuceDark);
      break;
    case 'tomato': {
      const half = Math.floor(w / 2) - 1;
      pill(ctx, x, top, half, h, C.tomato, C.tomatoDark);
      pill(ctx, x + w - half, top, half, h, C.tomato, C.tomatoDark);
      break;
    }
    case 'sauce':
      rect(ctx, x + 1, top, w - 2, h, C.sauce);
      rect(ctx, x + Math.round(w * 0.35), bottom, 1, 2, C.sauce);
      rect(ctx, x + Math.round(w * 0.6), bottom, 1, 1, C.sauce);
      break;
    case 'topBun': {
      const r = w / 2;
      const c = Math.round(cx);
      for (let row = 0; row < h; row++) {
        const v = (h - row - 0.5) / h;
        const hw = Math.max(1, Math.round(r * Math.sqrt(1 - v * v)));
        rect(ctx, c - hw, top + row, hw * 2, 1, C.outline);
        if (row > 0 && row < h - 1) rect(ctx, c - hw + 1, top + row, hw * 2 - 2, 1, row < h * 0.35 ? C.bunLight : C.bun);
      }
      const dot = w > 40 ? 2 : 1;
      for (const [fx, fy] of [[-0.45, 0.4], [-0.15, 0.22], [0.2, 0.3], [0.5, 0.55], [-0.3, 0.62], [0.05, 0.55]]) {
        rect(ctx, c + Math.round(fx * r), top + Math.round(fy * h), dot, 1, C.sesame);
      }
      break;
    }
  }
  return h;
}

/** Ingredient as shown in the counter tray: chunky, recognisable, fits a 24px slot. */
export function drawIcon(ctx: Ctx, layer: Layer, cx: number, cy: number) {
  switch (layer) {
    case 'bottomBun':
      drawLayer(ctx, layer, cx, cy + 4, 20, { thick: 2.4 });
      return;
    case 'topBun':
      drawLayer(ctx, layer, cx, cy + 5, 22, { thick: 1.6 });
      return;
    case 'patty': // cooked patty from above
      disc(ctx, cx, cy, 9, C.outline);
      disc(ctx, cx, cy, 8, C.meat);
      disc(ctx, cx, cy, 5, C.meatLight);
      rect(ctx, cx - 3, cy - 1, 1, 1, C.meat);
      rect(ctx, cx + 2, cy + 2, 1, 1, C.meat);
      return;
    case 'cheese': // a square slice with holes
      pill(ctx, cx - 8, cy - 8, 16, 16, C.cheese);
      disc(ctx, cx - 3, cy - 3, 1, '#d9a520');
      disc(ctx, cx + 3, cy + 2, 2, '#d9a520');
      rect(ctx, cx - 4, cy + 4, 2, 1, '#d9a520');
      return;
    case 'lettuce': // a ruffled leaf
      disc(ctx, cx, cy, 9, C.lettuceDark);
      disc(ctx, cx, cy, 8, C.lettuce);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        disc(ctx, cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, 2, C.lettuce);
      }
      rect(ctx, cx, cy - 6, 1, 12, '#a4dc8a');
      rect(ctx, cx - 3, cy - 2, 3, 1, '#a4dc8a');
      rect(ctx, cx + 1, cy + 1, 3, 1, '#a4dc8a');
      return;
    case 'tomato': // a round slice with seeds
      disc(ctx, cx, cy, 9, C.tomatoDark);
      disc(ctx, cx, cy, 8, C.tomato);
      disc(ctx, cx, cy, 5, '#f07a6e');
      for (const [dx, dy] of [[-3, -2], [2, -3], [3, 2], [-2, 3]]) rect(ctx, cx + dx, cy + dy, 1, 2, '#ffe08a');
      return;
    case 'sauce': // squeeze bottle
      pill(ctx, cx - 2, cy - 11, 4, 4, C.white);
      pill(ctx, cx - 4, cy - 8, 8, 17, C.sauce);
      rect(ctx, cx - 3, cy - 1, 6, 3, C.white);
      return;
  }
}

/** Bouncing "drag me next" arrow pointing down. */
export function drawArrow(ctx: Ctx, cx: number, top: number) {
  rect(ctx, cx - 2, top, 5, 5, C.outline);
  rect(ctx, cx - 1, top, 3, 5, C.flameB);
  for (let i = 0; i < 5; i++) {
    const w = 11 - i * 2;
    rect(ctx, cx - (w >> 1) - 1, top + 5 + i, w + 2, 1, C.outline);
    if (w > 1) rect(ctx, cx - (w >> 1), top + 5 + i, w, 1, C.flameB);
  }
  rect(ctx, cx, top + 10, 1, 1, C.outline);
}

/** Wall fire alarm. Flashes red (with a glow) while `ringing`. */
export function drawAlarm(ctx: Ctx, x: number, y: number, ringing: boolean, time: number) {
  const on = ringing && Math.floor(time * 4) % 2 === 0;
  if (on) {
    ctx.globalAlpha = 0.35;
    disc(ctx, x + 4, y + 3, 7, C.alarmRed);
    ctx.globalAlpha = 1;
  }
  pill(ctx, x, y, 9, 7, C.white);
  rect(ctx, x + 3, y + 2, 3, 3, on ? C.alarmRed : C.whiteShade);
}

/** Gold coin (wallet icon). */
export function drawCoin(ctx: Ctx, cx: number, cy: number) {
  disc(ctx, cx, cy, 5, C.outline);
  disc(ctx, cx, cy, 4, '#f4c542');
  disc(ctx, cx, cy, 2, '#d9a520');
  rect(ctx, cx - 2, cy - 3, 2, 1, '#fff3b0');
  rect(ctx, cx, cy - 1, 1, 3, '#fff3b0');
}

// ---------- Tiny versions for the restaurant map ----------

const MINI: Record<Layer, [h: number, color: string]> = {
  bottomBun: [2, C.bun],
  patty: [1, C.meat],
  cheese: [1, C.cheese],
  lettuce: [1, C.lettuce],
  tomato: [1, C.tomato],
  sauce: [1, C.sauce],
  topBun: [2, C.bun],
};

/** A few-pixel burger (or partial burger) for counters, tables and the chef's hands. */
export function drawMiniBurger(ctx: Ctx, layers: readonly Layer[], cx: number, bottom: number, w: number, burnt = false) {
  let y = Math.round(bottom);
  const x = Math.round(cx - w / 2);
  const total = layers.reduce((s, l) => s + MINI[l][0], 0);
  rect(ctx, x - 1, y - total - 1, w + 2, total + 2, C.outline);
  for (const l of layers) {
    const [h, color] = MINI[l];
    y -= h;
    const inset = l === 'topBun' ? 1 : 0;
    rect(ctx, x + inset, y, w - inset * 2, h, l === 'patty' && burnt ? C.burnt : color);
  }
}

// ---------- Smoke & steam ----------

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  dark: boolean;
}

export class Smoke {
  private puffs: Puff[] = [];

  emit(x: number, y: number, dark: boolean, size = 1) {
    this.puffs.push({
      x: x + (Math.random() - 0.5) * 6 * size,
      y,
      vx: (Math.random() - 0.5) * 6 * size,
      vy: -(8 + Math.random() * 8) * size,
      age: 0,
      life: dark ? 1.6 : 0.9,
      size,
      dark,
    });
  }

  /** Emit at an average of `rate` puffs per second. */
  spray(dt: number, rate: number, x: number, y: number, dark: boolean, size = 1) {
    if (Math.random() < dt * rate) this.emit(x, y, dark, size);
  }

  update(dt: number) {
    for (const p of this.puffs) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.puffs = this.puffs.filter((p) => p.age < p.life);
  }

  draw(ctx: Ctx) {
    for (const p of this.puffs) {
      const t = p.age / p.life;
      ctx.globalAlpha = (p.dark ? 0.75 : 0.5) * (1 - t);
      disc(ctx, p.x, p.y, Math.max(1, Math.round(p.size * (1 + t * 2))), p.dark ? '#3a3a3a' : '#f2f2f2');
    }
    ctx.globalAlpha = 1;
  }
}
