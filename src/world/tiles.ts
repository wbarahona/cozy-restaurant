import { makeSprite, mirror } from '../gfx/pixelart';
import * as art from './tileArt';

export const TILE = 16;

export interface TileDef {
  /** Drawn first (e.g. floor under a table). */
  under?: HTMLCanvasElement;
  sprite: HTMLCanvasElement;
  solid: boolean;
  /** Wall-like tiles get a trim on top and a baseboard where they meet floor. */
  wall?: boolean;
}

const s = (name: string, rows: readonly string[]) =>
  makeSprite(name, rows, art.TILE_PALETTE);

const floor = s('floor', art.FLOOR);
const wall = s('wall', art.WALL);
const kFloor = s('kitchen floor', art.KITCHEN_FLOOR);
const kWall = s('kitchen wall', art.KITCHEN_WALL);

// Map legend: one character per tile in the map files.
// Dining hall: W wall, w window, K door, . floor, T table, [ ] chairs (left/right of a table), P plant, E mat
// Kitchen:     X wall, , floor, F fridge, G grill, C counter
export const TILES: Record<string, TileDef> = {
  '.': { sprite: floor, solid: false },
  W: { sprite: wall, solid: true, wall: true },
  w: { under: wall, sprite: s('window', art.WINDOW), solid: true, wall: true },
  K: { under: wall, sprite: s('door', art.DOOR), solid: false, wall: true },
  T: { under: floor, sprite: s('table', art.TABLE), solid: true },
  // Chairs face the table. Not solid: customers sit on them, and nobody
  // should get stuck behind one.
  '[': { under: floor, sprite: s('chair left', art.CHAIR), solid: false },
  ']': { under: floor, sprite: s('chair right', mirror(art.CHAIR)), solid: false },
  P: { under: floor, sprite: s('plant', art.PLANT), solid: true },
  E: { under: floor, sprite: s('mat', art.MAT), solid: false },

  // Kitchen
  ',': { sprite: kFloor, solid: false },
  X: { sprite: kWall, solid: true, wall: true },
  F: { under: kFloor, sprite: s('fridge', art.FRIDGE), solid: true },
  G: { under: kFloor, sprite: s('grill', art.GRILL), solid: true },
  C: { under: kFloor, sprite: s('counter', art.COUNTER), solid: true },
};
