// Time-of-day lighting: a colour wash multiplied over the scene (sunrise
// warmth, sunset gold, night blue), plus glowing lights drawn on top at night.

type RGB = [number, number, number];

interface Key {
  at: number; // minutes since midnight
  tint: RGB;
  strength: number; // 0 = no tint, 1 = full tint
  lamps: number; // 0 = lamps off, 1 = fully on
}

const h = (hh: number, mm = 0) => hh * 60 + mm;

const KEYS: Key[] = [
  { at: h(7), tint: [255, 176, 112], strength: 0.22, lamps: 0 }, // sunrise
  { at: h(8, 30), tint: [255, 255, 255], strength: 0, lamps: 0 }, // day
  { at: h(16, 30), tint: [255, 255, 255], strength: 0, lamps: 0 },
  { at: h(18), tint: [255, 154, 74], strength: 0.2, lamps: 0 }, // golden hour
  { at: h(18, 40), tint: [190, 120, 120], strength: 0.28, lamps: 0 }, // lamps flick on after this
  { at: h(19), tint: [122, 90, 160], strength: 0.38, lamps: 0.7 }, // dusk
  { at: h(20), tint: [31, 43, 92], strength: 0.55, lamps: 1 }, // night
  { at: h(24), tint: [31, 43, 92], strength: 0.55, lamps: 1 },
];

export interface Light {
  /** Multiply colour for the whole scene (white = unchanged). */
  wash: string;
  /** 0..1, how much lamps and lit windows glow. */
  lamps: number;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Lighting at a time of day. `strength` scales the tint (indoors is lit, so weaker). */
export function lightAt(minutes: number, strength = 1): Light {
  let i = KEYS.findIndex((k) => k.at > minutes);
  if (i <= 0) i = i === 0 ? 1 : KEYS.length - 1;
  const a = KEYS[i - 1];
  const b = KEYS[i];
  const t = Math.max(0, Math.min(1, (minutes - a.at) / (b.at - a.at)));
  const s = mix(a.strength, b.strength, t) * strength;
  const tint = a.tint.map((c, j) => mix(c, b.tint[j], t));
  const wash = tint.map((c) => Math.round(mix(255, c, s)));
  return { wash: `rgb(${wash.join(',')})`, lamps: mix(a.lamps, b.lamps, t) };
}

interface WindowKey {
  at: number;
  color: RGB;
  power: number;
}

/** Light coming in through windows: dawn, midday, sunset, night (moonlight). */
const WINDOW_KEYS: WindowKey[] = [
  { at: h(7), color: [255, 170, 100], power: 0.9 }, // dawn
  { at: h(9), color: [255, 246, 214], power: 1 }, // midday
  { at: h(16, 30), color: [255, 246, 214], power: 1 },
  { at: h(18), color: [255, 130, 90], power: 0.9 }, // sunset
  { at: h(19, 30), color: [140, 165, 255], power: 0.45 }, // night
  { at: h(24), color: [140, 165, 255], power: 0.45 },
];

/** Colour and strength of the light a window lets in at this time. */
export function windowLightAt(minutes: number): { color: string; power: number } {
  let i = WINDOW_KEYS.findIndex((k) => k.at > minutes);
  if (i <= 0) i = i === 0 ? 1 : WINDOW_KEYS.length - 1;
  const a = WINDOW_KEYS[i - 1];
  const b = WINDOW_KEYS[i];
  const t = Math.max(0, Math.min(1, (minutes - a.at) / (b.at - a.at)));
  const c = a.color.map((v, j) => Math.round(mix(v, b.color[j], t)));
  return { color: `rgb(${c.join(',')})`, power: mix(a.power, b.power, t) };
}

/** How much sunlight there is (0 at night, 1 in full day). */
export function daylight(minutes: number): number {
  const ramp = (a: number, b: number) => Math.max(0, Math.min(1, (minutes - a) / (b - a)));
  return Math.min(ramp(h(7), h(9)), 1 - ramp(h(17, 30), h(19, 30)));
}

/** Darken/tint everything drawn so far inside a rectangle. */
export function applyWash(ctx: CanvasRenderingContext2D, light: Light, x: number, y: number, w: number, h: number) {
  if (light.wash === 'rgb(255,255,255)') return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = light.wash;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/** A stepped (pixel-art) pool of warm light, added on top of the wash. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, power: number, color = '#ffcf7a') {
  if (power <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = color;
  for (const [rr, a] of [[r, 0.1], [r * 0.7, 0.12], [r * 0.4, 0.16]] as const) {
    ctx.globalAlpha = a * power;
    const R = Math.round(rr);
    for (let dy = -R; dy <= R; dy++) {
      const half = Math.round(Math.sqrt(R * R - dy * dy));
      ctx.fillRect(Math.round(x) - half, Math.round(y) + dy, half * 2 + 1, 1);
    }
  }
  ctx.restore();
}
