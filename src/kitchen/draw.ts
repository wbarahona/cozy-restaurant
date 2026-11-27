// Pixel-art drawing helpers for the kitchen close-ups. These are drawn with
// rectangles (not string grids) because they're bigger, change colour
// while cooking, and come in several sizes.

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

export function drawCheck(ctx: Ctx, cx: number, cy: number) {
  const pts = [[-3, 0], [-2, 1], [-1, 2], [0, 1], [1, 0], [2, -1], [3, -2]];
  for (const [dx, dy] of pts) rect(ctx, cx + dx - 1, cy + dy - 1, 3, 3, C.outline);
  for (const [dx, dy] of pts) rect(ctx, cx + dx, cy + dy, 1, 1, C.check);
}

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
