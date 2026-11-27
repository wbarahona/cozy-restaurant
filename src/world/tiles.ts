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
  /** Force a baseboard even though the tile has an `under` layer. */
  baseboard?: boolean;
  /** Drawn after all tiles, at this tile's corner (can cover neighbours, e.g. a 2x2 window). */
  overlay?: HTMLCanvasElement;
  /** An extractor duct runs from this tile's sprite up through the wall above to the ceiling. */
  duct?: boolean;
}

const s = (name: string, rows: readonly string[]) =>
  makeSprite(name, rows, art.TILE_PALETTE);

const floor = s('floor', art.FLOOR);
const wall = s('wall', art.WALL);
const kFloor = s('kitchen floor', art.KITCHEN_FLOOR);
const kWall = s('kitchen wall', art.KITCHEN_WALL);

/** Lots you don't own: solid darkness. */
const voidTile = document.createElement('canvas');
voidTile.width = voidTile.height = TILE;
voidTile.getContext('2d')!.fillStyle = '#1b1b1f';
voidTile.getContext('2d')!.fillRect(0, 0, TILE, TILE);

// Map legend: one character per tile in the map files.
// Dining hall: W wall, w window, K door, . floor, T table, [ ] chairs (left/right of a table), P plant, E mat
// Partition:   { | / ( top, wall, doorway, wall end with the kitchen on the left; } ! ? ) on the right
// Kitchen:     X wall, , floor, F fridge, G stove (estufa), M comal, R fryer (freidora), C counter
export const TILES: Record<string, TileDef> = {
  '#': { sprite: voidTile, solid: true },
  '.': { sprite: floor, solid: false },
  W: { sprite: wall, solid: true, wall: true },
  // Big window: anchors a 2x2-tile window over the wall to its right and below.
  w: { sprite: wall, solid: true, wall: true, overlay: s('big window', art.BIG_WINDOW) },
  K: { under: wall, sprite: s('door', art.DOOR), solid: false, wall: true },
  // Front entrance (south-side branches): opens onto the pavement.
  O: { under: wall, sprite: s('entrance', art.DOOR), solid: false, wall: true },
  // Same door set in a kitchen-tiled wall.
  k: { under: kWall, sprite: s('kitchen door', art.DOOR), solid: false, wall: true },
  T: { under: floor, sprite: s('table', art.TABLE), solid: true },
  // Chairs face the table. Not solid: customers sit on them, and nobody
  // should get stuck behind one.
  '[': { under: floor, sprite: s('chair left', art.CHAIR), solid: false },
  ']': { under: floor, sprite: s('chair right', mirror(art.CHAIR)), solid: false },
  P: { under: floor, sprite: s('plant', art.PLANT), solid: true },
  E: { under: floor, sprite: s('mat', art.MAT), solid: false },

  // Partition between a kitchen and a dining hall, with a doorway.
  '|': { under: floor, sprite: s('partition L', art.VWALL), solid: true },
  '/': { under: floor, sprite: s('partition door L', art.VDOOR), solid: false },
  '!': { under: floor, sprite: s('partition R', mirror(art.VWALL)), solid: true },
  '?': { under: floor, sprite: s('partition door R', mirror(art.VDOOR)), solid: false },
  '(': { under: floor, sprite: s('wall end L', art.WALL_END), solid: true },
  ')': { under: floor, sprite: s('wall end R', mirror(art.WALL_END)), solid: true },
  // Partition starting at the top of a kitchen wall (south-side branches).
  '<': { under: floor, sprite: s('partition cap L', art.VWALL_TOP), solid: true },
  '>': { under: floor, sprite: s('partition cap R', mirror(art.VWALL_TOP)), solid: true },
  // The partition carries on up through the back wall.
  '{': { under: wall, sprite: s('partition top L', art.VWALL), solid: true, wall: true, baseboard: true },
  '}': { under: wall, sprite: s('partition top R', mirror(art.VWALL)), solid: true, wall: true, baseboard: true },

  // Kitchen
  ',': { sprite: kFloor, solid: false },
  X: { sprite: kWall, solid: true, wall: true },
  F: { under: kFloor, sprite: s('fridge', art.FRIDGE), solid: true },
  G: { under: kFloor, sprite: s('grill', art.GRILL), solid: true, duct: true },
  C: { under: kFloor, sprite: s('counter', art.COUNTER), solid: true },
  M: { under: kFloor, sprite: s('comal', art.COMAL), solid: true },
  R: { under: kFloor, sprite: s('freidora', art.FREIDORA), solid: true },
};
