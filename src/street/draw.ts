// Bird's-eye pixel art for the street map.
import { C, pill, rect } from '../kitchen/draw';
import { facesStreetDown, type Lot } from './layout';

type Ctx = CanvasRenderingContext2D;

export const LOT = 48;

const GRASS = '#7ab35a';
const GRASS_LIGHT = '#8cc56d';
const GRASS_DARK = '#5f9646';
const SIDEWALK = '#d6cfc2';
const SIDEWALK_LINE = '#bdb5a6';
const ROAD = '#4a4f54';
const ROAD_LINE = '#f4d03f';

/** Grass everywhere behind the lots. */
export function drawGround(ctx: Ctx, w: number, h: number) {
  rect(ctx, 0, 0, w, h, GRASS);
}

/** Road with pavements on both sides, spanning the screen; scrolls with `scroll`. */
export function drawRoad(ctx: Ctx, y: number, h: number, w: number, scroll: number) {
  const walk = 6;
  rect(ctx, 0, y, w, h, SIDEWALK);
  rect(ctx, 0, y + walk, w, h - walk * 2, ROAD);
  rect(ctx, 0, y + walk, w, 1, C.outline);
  rect(ctx, 0, y + h - walk - 1, w, 1, C.outline);
  const off = ((scroll % 12) + 12) % 12;
  for (let x = -off; x < w; x += 12) {
    rect(ctx, x, y, 1, walk, SIDEWALK_LINE);
    rect(ctx, x, y + h - walk, 1, walk, SIDEWALK_LINE);
  }
  const dash = ((scroll % 14) + 14) % 14;
  for (let x = -dash; x < w; x += 14) rect(ctx, x, y + Math.floor(h / 2) - 1, 8, 2, ROAD_LINE);
}

/** An empty lot: a patch of grass with a little "for sale" sign. */
export function drawEmptyLot(ctx: Ctx, x: number, y: number) {
  rect(ctx, x + 1, y + 1, LOT - 2, LOT - 2, GRASS_LIGHT);
  // Dashed property line.
  for (let i = 2; i < LOT - 2; i += 4) {
    rect(ctx, x + i, y + 1, 2, 1, GRASS_DARK);
    rect(ctx, x + i, y + LOT - 2, 2, 1, GRASS_DARK);
    rect(ctx, x + 1, y + i, 1, 2, GRASS_DARK);
    rect(ctx, x + LOT - 2, y + i, 1, 2, GRASS_DARK);
  }
  // Grass tufts.
  for (const [dx, dy] of [[8, 9], [36, 12], [14, 34], [33, 37], [24, 6], [6, 26], [40, 28]]) {
    rect(ctx, x + dx, y + dy, 1, 2, GRASS_DARK);
    rect(ctx, x + dx + 2, y + dy, 1, 2, GRASS_DARK);
    rect(ctx, x + dx + 1, y + dy - 1, 1, 3, GRASS_DARK);
  }
  // For-sale sign.
  rect(ctx, x + 23, y + 24, 2, 8, C.woodDark);
  pill(ctx, x + 16, y + 15, 16, 10, C.white);
  rect(ctx, x + 18, y + 18, 12, 1, C.alarmRed);
  rect(ctx, x + 18, y + 21, 8, 1, C.alarmRed);
}

/** Which sides of a lot touch another lot of the same owner (one shared building). */
export interface Joins {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

/** Height of the south-facing wall we see below the roof (camera looks north). */
export const WALL_H = 12;

const FACADE = '#f3e3c3';
const FACADE_SHADE = '#e2cda5';
const BRICK = '#b06a4f';
const MORTAR = '#8f5440';
const BIN = '#4f8a5b';
const BIN_DARK = '#3a6a44';

/**
 * The roof: inset with an outline on open sides, running edge-to-edge (no
 * outline, no gap) on sides joined to the same owner's next lot. At the
 * bottom of a building the roof stops above the visible wall.
 */
function drawRoof(ctx: Ctx, x: number, y: number, j: Joins, roof: string, roofDark: string) {
  const l = j.left ? 0 : 2;
  const r = j.right ? 0 : 2;
  const t = j.up ? 0 : 2;
  const rx = x + l;
  const ry = y + t;
  const rw = LOT - l - r;
  const bottom = j.down ? y + LOT : y + LOT - WALL_H; // roof edge (eave) over the wall
  const rh = bottom - ry;

  rect(ctx, rx, ry, rw, rh, C.outline);
  const il = j.left ? 0 : 1;
  const ir = j.right ? 0 : 1;
  const it = j.up ? 0 : 1;
  rect(ctx, rx + il, ry + it, rw - il - ir, rh - it - (j.down ? 0 : 1), roof);

  // Shingle rows, aligned to the lot grid so joined roofs line up.
  for (let sy = y + 7; sy < bottom - 1; sy += 5) {
    if (sy <= ry + it) continue;
    rect(ctx, rx + il, sy, rw - il - ir, 1, roofDark);
  }
  // Eave shadow along the bottom edge.
  if (!j.down) rect(ctx, rx + il, bottom - 2, rw - il - ir, 1, roofDark);

  // Round off the top corners (the bottom meets the wall).
  if (!j.up && !j.left) rect(ctx, rx, ry, 1, 1, GRASS);
  if (!j.up && !j.right) rect(ctx, rx + rw - 1, ry, 1, 1, GRASS);
}

/** The wall strip under the eave, spanning the lot (and joined neighbours). */
function wallBox(ctx: Ctx, x: number, y: number, j: Joins, fill: string) {
  const l = j.left ? 0 : 2;
  const r = j.right ? 0 : 2;
  const wy = y + LOT - WALL_H;
  rect(ctx, x + l, wy, LOT - l - r, WALL_H, C.outline);
  rect(ctx, x + l + (j.left ? 0 : 1), wy, LOT - l - r - (j.left ? 0 : 1) - (j.right ? 0 : 1), WALL_H - 1, fill);
  return wy;
}

/** Shop front (north side of the street): awning, windows, front door. */
function drawFrontWall(ctx: Ctx, x: number, y: number, j: Joins, stripe: string) {
  const wy = wallBox(ctx, x, y, j, FACADE);
  const l = j.left ? 0 : 3;
  const r = j.right ? 0 : 3;
  // Striped awning just under the eave, with a scalloped edge.
  for (let sx = x + l; sx < x + LOT - r; sx++) {
    const c = (sx - x) % 4 < 2 ? stripe : C.white;
    rect(ctx, sx, wy, 1, 3, c);
    if ((sx - x) % 4 === 0 || (sx - x) % 4 === 1) rect(ctx, sx, wy + 3, 1, 1, c);
  }
  rect(ctx, x + l, wy + 4, LOT - l - r, 1, FACADE_SHADE);
  // Windows.
  for (const wx of [x + 6, x + 32]) {
    rect(ctx, wx, wy + 5, 10, 5, C.outline);
    rect(ctx, wx + 1, wy + 6, 8, 3, C.steelLight);
    rect(ctx, wx + 1, wy + 6, 2, 1, C.white);
  }
  // Front door.
  rect(ctx, x + 20, wy + 4, 8, 7, C.outline);
  rect(ctx, x + 21, wy + 5, 6, 6, C.woodLight);
  rect(ctx, x + 22, wy + 6, 4, 2, C.steelLight);
}

/** A plain wall with two windows (no awning, no door). */
function drawPlainWall(ctx: Ctx, x: number, y: number, j: Joins) {
  const wy = wallBox(ctx, x, y, j, FACADE);
  rect(ctx, x + (j.left ? 0 : 3), wy, LOT - (j.left ? 0 : 3) - (j.right ? 0 : 3), 1, FACADE_SHADE);
  for (const wx of [x + 10, x + 28]) {
    rect(ctx, wx, wy + 3, 10, 6, C.outline);
    rect(ctx, wx + 1, wy + 4, 8, 4, C.steelLight);
    rect(ctx, wx + 1, wy + 4, 2, 1, C.white);
  }
}

/** Back of the building (south side of the street): brick, back door, bins. */
/** `kitchen`: kitchens get a back door and bins; a dining hall's back wall is plain. */
function drawBackWall(ctx: Ctx, x: number, y: number, j: Joins, kitchen: boolean) {
  const wy = wallBox(ctx, x, y, j, BRICK);
  const l = j.left ? 0 : 3;
  const r = j.right ? 0 : 3;
  for (let row = 0; row < 3; row++) {
    const by = wy + 3 + row * 3;
    rect(ctx, x + l, by, LOT - l - r, 1, MORTAR);
    for (let bx = x + l + (row % 2 ? 2 : 5); bx < x + LOT - r; bx += 6) rect(ctx, bx, by - 2, 1, 2, MORTAR);
  }
  if (!kitchen) return;
  // Metal back door with a little step.
  rect(ctx, x + 30, wy + 2, 9, 9, C.outline);
  rect(ctx, x + 31, wy + 3, 7, 8, C.steel);
  rect(ctx, x + 36, wy + 7, 1, 1, C.outline);
  rect(ctx, x + 29, wy + WALL_H - 1, 11, 2, '#9a9590');
  // Trash cans standing outside.
  for (const bx of [x + 9, x + 18]) {
    rect(ctx, bx, wy + 4, 7, 9, C.outline);
    rect(ctx, bx + 1, wy + 6, 5, 6, BIN);
    rect(ctx, bx + 1, wy + 5, 5, 1, BIN_DARK);
    rect(ctx, bx + 3, wy + 4, 1, 1, BIN_DARK);
    rect(ctx, bx + 2, wy + 8, 1, 3, BIN_DARK);
  }
}

/**
 * A building seen from above, tilted north: roof, plus the south-facing wall
 * at the bottom of the building. North of the street that wall is the shop
 * front; south of the street it's the back (the front faces away from us).
 */
export function drawBuilding(ctx: Ctx, x: number, y: number, lot: Lot, joins: Joins) {
  const owner = lot.owner!;
  const north = facesStreetDown(lot.row);
  drawRoof(ctx, x, y, joins, owner.roof, owner.roofDark);

  if (lot.kind === 'kitchen') {
    const c = chimneyAt(lot, x, y);
    pill(ctx, c.x - 4, c.y, 9, 11, '#8d6e63');
    rect(ctx, c.x - 2, c.y + 2, 5, 3, C.outline);
    const vy = north ? y + 10 : y + 16;
    pill(ctx, x + 8, vy, 10, 8, C.steel);
    rect(ctx, x + 10, vy + 2, 6, 1, C.grate);
    rect(ctx, x + 10, vy + 4, 6, 1, C.grate);
  } else {
    // Skylights over the dining room.
    const sy = north ? y + 10 : y + 18;
    pill(ctx, x + 9, sy, 10, 8, C.steelLight);
    pill(ctx, x + 29, sy, 10, 8, C.steelLight);
  }

  if (!joins.down) {
    // South of the road we always see backs. North of it, only the street
    // row is a shop front; a back-row lot shows a plain side wall.
    if (!north) drawBackWall(ctx, x, y, joins, lot.kind === 'kitchen');
    else if (lot.row === 1) drawFrontWall(ctx, x, y, joins, owner.player ? C.alarmRed : owner.roof);
    else drawPlainWall(ctx, x, y, joins);
  }
}

/** Where a kitchen's chimney sits (for smoke). */
export function chimneyAt(lot: Lot, x: number, y: number): { x: number; y: number } {
  return { x: x + 36, y: facesStreetDown(lot.row) ? y + 8 : y + 16 };
}
