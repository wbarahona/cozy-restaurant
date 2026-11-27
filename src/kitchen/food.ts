// Pixel-art food: things cooking at stations (top-down, browning as they
// cook), ingredient icons for trays, and dish icons for bubbles and plates.
import { C, disc, ellipse, pill, rect } from './draw';
import { COOKABLES, type CookId, type DishId, type IngredientId } from './menu';
import { itemBurnt, type CookItem } from './model';

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];

const hex = (c: RGB) => `rgb(${c.map(Math.round).join(',')})`;
const lerp = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t))) as RGB;

/** Raw and cooked colours for each cookable. */
const SHADES: Record<CookId, [raw: RGB, done: RGB]> = {
  tortilla: [[239, 224, 184], [226, 184, 120]],
  tostada: [[239, 224, 184], [217, 160, 64]],
  carne: [[192, 80, 90], [122, 63, 34]],
  huevo: [[247, 245, 240], [240, 226, 190]],
  polloAsado: [[240, 200, 168], [184, 112, 42]],
  pollo: [[240, 200, 160], [200, 130, 42]],
  arroz: [[242, 239, 230], [232, 200, 136]],
  chopSuey: [[154, 208, 106], [106, 154, 58]],
  tajadas: [[200, 216, 112], [224, 176, 64]],
  maduro: [[240, 192, 96], [184, 96, 30]],
  wantan: [[243, 227, 195], [217, 160, 64]],
};
const BURNT: RGB = [43, 29, 23];

/** Colour of a side that has cooked `seconds`. */
function shade(id: CookId, seconds: number): string {
  const { done, burn } = COOKABLES[id];
  const [raw, cooked] = SHADES[id];
  if (seconds >= burn) return hex(BURNT);
  if (seconds < done) return hex(lerp(raw, cooked, seconds / done));
  return hex(lerp(cooked, lerp(cooked, BURNT, 0.5), (seconds - done) / (burn - done)));
}

const RAW = (id: CookId): CookItem => ({ id, down: 0, cook: [0, 0] });
const DONE = (id: CookId): CookItem => ({ id, down: 0, cook: [COOKABLES[id].done, COOKABLES[id].done] });

// ---------- Cooking (big, at the station) ----------

/** An item cooking (or raw, in the tray). The rim shows the side on the heat; the middle the side facing up. */
export function drawCooking(ctx: Ctx, item: CookItem, cx: number, cy: number) {
  const id = item.id;
  const two = COOKABLES[id].sides === 2;
  const down = shade(id, item.cook[item.down]);
  const up = two ? shade(id, item.cook[item.down === 0 ? 1 : 0]) : down;
  const spots = item.cook[item.down] > COOKABLES[id].done * 0.6;

  switch (id) {
    case 'tortilla':
    case 'tostada':
      disc(ctx, cx, cy, 11, C.outline);
      disc(ctx, cx, cy, 10, down);
      disc(ctx, cx, cy, 7, up);
      if (spots) for (const [dx, dy] of [[-4, -2], [3, -4], [5, 2], [-2, 4], [1, 0]]) rect(ctx, cx + dx, cy + dy, 2, 1, '#b07a3c');
      break;
    case 'huevo':
      disc(ctx, cx, cy, 10, C.outline);
      disc(ctx, cx, cy, 9, down);
      disc(ctx, cx, cy, 7, up);
      disc(ctx, cx + 1, cy - 1, 3, C.outline);
      disc(ctx, cx + 1, cy - 1, 2, '#f4b13a');
      break;
    case 'carne':
      pill(ctx, cx - 11, cy - 7, 22, 14, down);
      rect(ctx, cx - 8, cy - 4, 16, 8, up);
      for (const dx of [-5, 0, 5]) rect(ctx, cx + dx, cy - 4, 1, 8, 'rgba(0,0,0,0.25)'); // grill marks
      break;
    case 'polloAsado':
    case 'pollo':
      ellipse(ctx, cx - 2, cy, 11, 7, C.outline);
      ellipse(ctx, cx - 2, cy, 10, 6, down);
      ellipse(ctx, cx - 3, cy - 1, 6, 3, up);
      if (id === 'pollo') {
        rect(ctx, cx + 7, cy - 1, 6, 3, C.outline);
        rect(ctx, cx + 8, cy, 4, 1, C.white);
        disc(ctx, cx + 13, cy, 2, C.outline);
        disc(ctx, cx + 13, cy, 1, C.white);
      }
      break;
    case 'arroz':
    case 'chopSuey':
      disc(ctx, cx, cy, 10, C.outline);
      disc(ctx, cx, cy, 9, down);
      disc(ctx, cx, cy, 6, up);
      for (const [dx, dy, c] of [[-4, -3, '#6abe4f'], [3, -4, '#e08a30'], [5, 3, '#6abe4f'], [-3, 4, '#e08a30'], [0, 0, '#7a3f22']] as const) {
        rect(ctx, cx + dx, cy + dy, 2, 2, id === 'arroz' ? c : '#e8d070');
      }
      break;
    case 'tajadas':
      for (const dx of [-7, -1, 5]) {
        pill(ctx, cx + dx - 2, cy - 9, 5, 18, down);
        rect(ctx, cx + dx - 1, cy - 8, 3, 1, 'rgba(255,255,255,0.35)');
      }
      break;
    case 'maduro':
      for (const [dx, dy] of [[-5, -5], [2, -1], [-3, 5]]) {
        ellipse(ctx, cx + dx, cy + dy, 6, 3, C.outline);
        ellipse(ctx, cx + dx, cy + dy, 5, 2, down);
      }
      break;
    case 'wantan':
      for (let row = 0; row < 12; row++) {
        const w = 2 + row * 2;
        rect(ctx, cx - w / 2 - 1, cy - 6 + row, w + 2, 1, C.outline);
        if (row > 0 && row < 11) rect(ctx, cx - w / 2, cy - 6 + row, w, 1, down);
      }
      rect(ctx, cx - 2, cy + 2, 4, 2, up);
      break;
  }
}

// ---------- Ingredient icons (tray, ready board, plate) ----------

/** A small cooked item (done, or burnt). */
function cookedMini(ctx: Ctx, id: CookId, cx: number, cy: number, burnt = false) {
  const c = burnt ? hex(BURNT) : hex(SHADES[id][1]);
  switch (id) {
    case 'tortilla':
    case 'tostada':
      disc(ctx, cx, cy, 6, C.outline);
      disc(ctx, cx, cy, 5, c);
      rect(ctx, cx - 2, cy - 1, 2, 1, '#b07a3c');
      rect(ctx, cx + 2, cy + 2, 1, 1, '#b07a3c');
      break;
    case 'huevo':
      disc(ctx, cx, cy, 6, C.outline);
      disc(ctx, cx, cy, 5, burnt ? c : C.white);
      disc(ctx, cx, cy, 2, '#f4b13a');
      break;
    case 'carne':
      pill(ctx, cx - 6, cy - 4, 12, 8, c);
      rect(ctx, cx - 2, cy - 3, 1, 6, 'rgba(0,0,0,0.25)');
      rect(ctx, cx + 2, cy - 3, 1, 6, 'rgba(0,0,0,0.25)');
      break;
    case 'pollo':
    case 'polloAsado':
      ellipse(ctx, cx - 1, cy, 6, 4, C.outline);
      ellipse(ctx, cx - 1, cy, 5, 3, c);
      if (id === 'pollo') rect(ctx, cx + 4, cy - 1, 3, 2, C.white);
      break;
    case 'arroz':
    case 'chopSuey':
      disc(ctx, cx, cy, 6, C.outline);
      disc(ctx, cx, cy, 5, c);
      rect(ctx, cx - 2, cy - 2, 1, 1, '#6abe4f');
      rect(ctx, cx + 2, cy + 1, 1, 1, '#e08a30');
      break;
    case 'tajadas':
      for (const dx of [-4, 0, 4]) pill(ctx, cx + dx - 1, cy - 6, 3, 12, c);
      break;
    case 'maduro':
      for (const [dx, dy] of [[-2, -3], [2, 0], [-1, 3]]) {
        ellipse(ctx, cx + dx, cy + dy, 4, 2, C.outline);
        ellipse(ctx, cx + dx, cy + dy, 3, 1, c);
      }
      break;
    case 'wantan':
      for (let row = 0; row < 7; row++) rect(ctx, cx - row - 1, cy - 3 + row, row * 2 + 2, 1, row === 0 || row === 6 ? C.outline : c);
      break;
  }
}

function bottle(ctx: Ctx, cx: number, cy: number, body: string, cap = C.white) {
  pill(ctx, cx - 2, cy - 7, 4, 3, cap);
  pill(ctx, cx - 4, cy - 5, 8, 12, body);
  rect(ctx, cx - 3, cy - 1, 6, 2, 'rgba(255,255,255,0.45)');
}

/** Ingredient icon, about 12x12, centred on (cx, cy). */
export function drawIngredient(ctx: Ctx, id: IngredientId, cx: number, cy: number, burnt = false) {
  if (id in COOKABLES) return cookedMini(ctx, id as CookId, cx, cy, burnt);
  switch (id) {
    case 'frijoles':
      ellipse(ctx, cx, cy + 2, 7, 4, C.outline);
      ellipse(ctx, cx, cy + 2, 6, 3, '#9a6a40');
      ellipse(ctx, cx, cy, 5, 2, '#6e2e22');
      rect(ctx, cx - 2, cy - 1, 1, 1, '#8e4a30');
      rect(ctx, cx + 2, cy, 1, 1, '#8e4a30');
      break;
    case 'queso':
      pill(ctx, cx - 6, cy - 4, 12, 9, '#fbf6e6');
      rect(ctx, cx - 3, cy - 1, 1, 1, '#e2d8b8');
      rect(ctx, cx + 2, cy + 1, 1, 1, '#e2d8b8');
      break;
    case 'mantequilla':
      pill(ctx, cx - 5, cy - 4, 10, 10, '#d6d2c8');
      ellipse(ctx, cx, cy - 2, 4, 2, '#fff8e7');
      rect(ctx, cx - 1, cy - 3, 3, 1, C.white);
      break;
    case 'repollo':
      disc(ctx, cx, cy, 6, C.outline);
      disc(ctx, cx, cy, 5, '#b8dc8a');
      rect(ctx, cx - 3, cy - 2, 6, 1, '#8cc56d');
      rect(ctx, cx - 2, cy + 1, 5, 1, '#8cc56d');
      break;
    case 'salsaRoja':
      return bottle(ctx, cx, cy, C.sauce);
    case 'salsaBlanca':
      return bottle(ctx, cx, cy, '#f3ecd8', '#c8302a');
    case 'mostaza':
      return bottle(ctx, cx, cy, '#e8b020', '#c8302a');
    case 'soya':
      return bottle(ctx, cx, cy, '#3a2418', '#c8302a');
    case 'encurtido':
      pill(ctx, cx - 5, cy - 6, 10, 13, '#cfe6ee');
      rect(ctx, cx - 4, cy - 6, 8, 2, '#8d969b');
      ellipse(ctx, cx - 1, cy + 1, 2, 1, '#c85a9a');
      ellipse(ctx, cx + 2, cy + 3, 2, 1, '#c85a9a');
      break;
    case 'aguacate':
      ellipse(ctx, cx, cy, 5, 7, C.outline);
      ellipse(ctx, cx, cy, 4, 6, '#4a8a3a');
      ellipse(ctx, cx, cy, 3, 5, '#c8e07a');
      disc(ctx, cx, cy + 1, 2, '#7a4b2c');
      break;
    case 'limon':
      disc(ctx, cx, cy + 2, 6, C.outline);
      disc(ctx, cx, cy + 2, 5, '#4a9a3a');
      disc(ctx, cx, cy + 2, 4, '#d6ee9a');
      rect(ctx, cx - 6, cy + 3, 13, 6, 'rgba(0,0,0,0)');
      rect(ctx, cx, cy - 2, 1, 4, '#4a9a3a');
      break;
    case 'verduras':
      for (const [dx, dy, c] of [[-4, -3, '#6abe4f'], [1, -4, '#e08a30'], [-2, 1, '#f4d03f'], [3, 1, '#6abe4f'], [-4, 3, '#e08a30']] as const) {
        rect(ctx, cx + dx - 1, cy + dy - 1, 4, 4, C.outline);
        rect(ctx, cx + dx, cy + dy, 2, 2, c);
      }
      break;
  }
}

/** A raw item as it sits in a station's supply tray. */
export const drawRaw = (ctx: Ctx, id: CookId, cx: number, cy: number) => drawCooking(ctx, RAW(id), cx, cy);
/** A finished item, as it lands on the "ready" board. */
export const drawDone = (ctx: Ctx, id: CookId, cx: number, cy: number) => drawCooking(ctx, DONE(id), cx, cy);
export const isBurnt = itemBurnt;

// ---------- Dish icons ----------

/** A folded baleada (half moon), with whatever peeks out of it. */
function baleada(ctx: Ctx, cx: number, cy: number, extras: string[]) {
  for (let row = 0; row < 7; row++) {
    const v = (7 - row) / 7;
    const hw = Math.round(7 * Math.sqrt(1 - v * v * 0.9));
    rect(ctx, cx - hw - 1, cy - 4 + row, hw * 2 + 2, 1, C.outline);
    if (row > 0) rect(ctx, cx - hw, cy - 4 + row, hw * 2, 1, '#ecd6a0');
  }
  rect(ctx, cx - 7, cy + 3, 15, 1, C.outline);
  rect(ctx, cx - 6, cy + 2, 13, 1, '#6e2e22'); // beans peeking out
  extras.forEach((c, i) => rect(ctx, cx - 5 + i * 3, cy + 2, 2, 1, c));
  rect(ctx, cx - 2, cy - 1, 1, 1, '#b07a3c');
  rect(ctx, cx + 3, cy, 1, 1, '#b07a3c');
}

function plate(ctx: Ctx, cx: number, cy: number) {
  ellipse(ctx, cx, cy, 8, 5, C.outline);
  ellipse(ctx, cx, cy, 7, 4, C.white);
}

/** Small dish icon (about 16x10), for order bubbles, hands and tables. */
export function drawDish(ctx: Ctx, dish: DishId, cx: number, cy: number, burnt = false) {
  const meat = burnt ? hex(BURNT) : '#b8702a';
  switch (dish) {
    case 'baleada':
      return baleada(ctx, cx, cy, []);
    case 'baleadaCasi':
      return baleada(ctx, cx, cy, ['#8cc56d', '#c85a9a']);
    case 'baleadaTodo':
      return baleada(ctx, cx, cy, ['#8cc56d', '#f4b13a', '#7a3f22', '#c85a9a']);
    case 'catrachas':
      for (const dx of [-3, 3]) {
        disc(ctx, cx + dx, cy, 5, C.outline);
        disc(ctx, cx + dx, cy, 4, burnt ? hex(BURNT) : '#d9a040');
        rect(ctx, cx + dx - 2, cy - 1, 3, 2, '#6e2e22');
        rect(ctx, cx + dx, cy + 1, 1, 1, '#fbf6e6');
      }
      break;
    case 'polloTajadas':
    case 'polloMostaza':
    case 'polloPoder':
      plate(ctx, cx, cy);
      for (const dx of [-5, -3]) rect(ctx, cx + dx, cy - 3, 1, 6, '#e0b040');
      ellipse(ctx, cx + 2, cy, 4, 3, C.outline);
      ellipse(ctx, cx + 2, cy, 3, 2, dish === 'polloPoder' ? '#a8662a' : meat);
      if (dish === 'polloTajadas') {
        rect(ctx, cx, cy - 1, 4, 1, C.sauce);
        rect(ctx, cx + 1, cy + 1, 3, 1, '#f3ecd8');
      } else {
        rect(ctx, cx, cy - 1, 4, 1, '#e8b020');
        if (dish === 'polloPoder') rect(ctx, cx + 5, cy + 1, 2, 2, '#4a9a3a');
      }
      break;
    case 'tipico':
      plate(ctx, cx, cy);
      rect(ctx, cx - 5, cy - 2, 4, 3, meat);
      rect(ctx, cx - 1, cy - 2, 3, 2, '#6e2e22');
      rect(ctx, cx + 2, cy - 1, 3, 2, '#c0702a');
      rect(ctx, cx - 3, cy + 1, 3, 2, '#fbf6e6');
      break;
    case 'arrozFrito':
      ellipse(ctx, cx, cy + 1, 7, 4, C.outline);
      ellipse(ctx, cx, cy + 1, 6, 3, '#9a6a40');
      ellipse(ctx, cx, cy - 1, 5, 3, '#e8c888');
      rect(ctx, cx - 2, cy - 2, 1, 1, '#6abe4f');
      rect(ctx, cx + 2, cy - 1, 1, 1, '#e08a30');
      break;
    case 'bandeja':
      pill(ctx, cx - 8, cy - 4, 17, 9, '#9a6a40');
      ellipse(ctx, cx - 4, cy, 3, 2, '#e8c888');
      ellipse(ctx, cx + 1, cy, 2, 2, '#6a9a3a');
      rect(ctx, cx + 4, cy - 2, 3, 3, '#d9a040');
      break;
  }
}

const bigCache = new Map<string, HTMLCanvasElement>();

/** The dish icon scaled up ×`scale` (crisp pixels), for the counter's plate. */
export function drawDishBig(ctx: Ctx, dish: DishId, cx: number, cy: number, scale: number, burnt = false) {
  const k = `${dish}:${burnt}`;
  let c = bigCache.get(k);
  if (!c) {
    c = document.createElement('canvas');
    c.width = 20;
    c.height = 14;
    const g = c.getContext('2d')!;
    drawDish(g, dish, 10, 7, burnt);
    bigCache.set(k, c);
  }
  ctx.drawImage(c, Math.round(cx - 10 * scale), Math.round(cy - 7 * scale), 20 * scale, 14 * scale);
}
