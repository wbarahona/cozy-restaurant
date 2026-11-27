import { makeSprite } from '../gfx/pixelart';
import { DOOR, DOOR_AJAR, DOOR_AJAR_STREET, DOOR_OPEN, DOOR_OPEN_STREET, TILE_PALETTE } from './tileArt';
import { TILE } from './tiles';
import type { TileMap } from './tilemap';

const OPEN_TIME = 0.1; // swings open fast when bumped...
const CLOSE_TIME = 0.25; // ...and eases shut
const HOLD_TIME = 0.3; // stays open a moment after you pass

type Frames = HTMLCanvasElement[];
const cache: Record<string, Frames> = {};
const makeFrames = (name: string, art: string[][]): Frames =>
  (cache[name] ??= art.map((rows, i) => makeSprite(`${name} ${i}`, rows, TILE_PALETTE)));
/** Inside doors show kitchen floor through the gap; the entrance shows the pavement. */
const insideFrames = () => makeFrames('door', [DOOR, DOOR_AJAR, DOOR_OPEN]);
const streetFrames = () => makeFrames('entrance', [DOOR, DOOR_AJAR_STREET, DOOR_OPEN_STREET]);

/** A swinging door that opens when someone steps into its tile. */
class Door {
  readonly x: number;
  readonly y: number;
  private openness = 0; // 0 closed .. 1 fully open
  private hold = 0;
  private readonly frames: () => Frames;

  constructor(x: number, y: number, frames: () => Frames) {
    this.x = x;
    this.y = y;
    this.frames = frames;
  }

  update(dt: number, someoneInside: boolean) {
    if (someoneInside) this.hold = HOLD_TIME;
    else this.hold = Math.max(0, this.hold - dt);

    if (this.hold > 0) this.openness = Math.min(1, this.openness + dt / OPEN_TIME);
    else this.openness = Math.max(0, this.openness - dt / CLOSE_TIME);
  }

  get frame(): HTMLCanvasElement {
    const f = this.frames();
    if (this.openness < 0.34) return f[0];
    if (this.openness < 0.8) return f[1];
    return f[2];
  }
}

export class Doors {
  private readonly doors: Door[];

  constructor(map: TileMap) {
    this.doors = [
      ...[...map.positionsOf('K'), ...map.positionsOf('k')].map(({ x, y }) => new Door(x, y, insideFrames)),
      ...map.positionsOf('O').map(({ x, y }) => new Door(x, y, streetFrames)),
    ];
  }

  /** `occupied` tells whether someone is in (or stepping into) a tile. */
  update(dt: number, occupied: (x: number, y: number) => boolean) {
    for (const d of this.doors) d.update(dt, occupied(d.x, d.y));
  }

  draw(ctx: CanvasRenderingContext2D, offsetX: number, offsetY: number) {
    for (const d of this.doors) {
      ctx.drawImage(d.frame, offsetX + d.x * TILE, offsetY + d.y * TILE);
    }
  }
}
