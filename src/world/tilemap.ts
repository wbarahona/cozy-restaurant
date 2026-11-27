import { TILE, TILES, type TileDef } from './tiles';
import { TILE_PALETTE } from './tileArt';

export interface MapData {
  name: string;
  rows: readonly string[];
}

export class TileMap {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  private readonly rows: readonly string[];
  /** Whole room pre-rendered once; drawn with a single drawImage per frame. */
  readonly image: HTMLCanvasElement;

  constructor(data: MapData) {
    this.name = data.name;
    this.rows = data.rows;
    this.height = data.rows.length;
    this.width = data.rows[0].length;

    data.rows.forEach((row, y) => {
      if (row.length !== this.width) {
        throw new Error(`Map "${data.name}" row ${y} is ${row.length} wide, expected ${this.width}`);
      }
      for (const ch of row) {
        if (!TILES[ch]) throw new Error(`Map "${data.name}" uses unknown tile "${ch}"`);
      }
    });

    this.image = this.prerender();
  }

  tileAt(x: number, y: number): TileDef | undefined {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return undefined;
    return TILES[this.rows[y][x]];
  }

  /** The map character at a tile (undefined off-map). */
  charAt(x: number, y: number): string | undefined {
    return this.rows[y]?.[x];
  }

  /** Every tile position using the given map character. */
  positionsOf(ch: string): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    this.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === ch) out.push({ x, y });
    });
    return out;
  }

  /** Off-map counts as solid so nobody walks out of the room. */
  isSolid(x: number, y: number): boolean {
    return this.tileAt(x, y)?.solid ?? true;
  }

  /** Wooden crown trim where a wall starts, baseboard where it meets the floor. */
  private drawWallTrim(ctx: CanvasRenderingContext2D, tile: TileDef, x: number, y: number, px: number, py: number) {
    if (!tile.wall) return;
    if (!this.tileAt(x, y - 1)?.wall) {
      ctx.fillStyle = TILE_PALETTE.d;
      ctx.fillRect(px, py, TILE, 1);
      ctx.fillStyle = TILE_PALETTE.e;
      ctx.fillRect(px, py + 1, TILE, 1);
    }
    // Doors and windows reach the floor without a baseboard.
    if ((tile.baseboard ?? !tile.under) && !this.tileAt(x, y + 1)?.wall) {
      ctx.fillStyle = TILE_PALETTE.e;
      ctx.fillRect(px, py + 13, TILE, 1);
      ctx.fillStyle = TILE_PALETTE.d;
      ctx.fillRect(px, py + 14, TILE, 2);
    }
  }

  private prerender(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.width * TILE;
    canvas.height = this.height * TILE;
    const ctx = canvas.getContext('2d')!;

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const tile = this.tileAt(x, y)!;
        const px = x * TILE;
        const py = y * TILE;

        // Overlays (doors, partitions...) go on top of their wall's trim;
        // a plain wall tile is its own base, so its trim goes on top of it.
        if (tile.under) {
          ctx.drawImage(tile.under, px, py);
          this.drawWallTrim(ctx, tile, x, y, px, py);
          // Tall sprites (the fridge) stand on the tile and rise over the one above.
          ctx.drawImage(tile.sprite, px, py + TILE - tile.sprite.height);
        } else {
          ctx.drawImage(tile.sprite, px, py);
          this.drawWallTrim(ctx, tile, x, y, px, py);
        }
      }
    }
    // Second pass: things that cover neighbouring tiles.
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const tile = this.tileAt(x, y)!;
        if (tile.overlay) ctx.drawImage(tile.overlay, x * TILE, y * TILE);
        if (tile.duct) this.drawDuct(ctx, x, y, tile.sprite.height);
      }
    }
    return canvas;
  }

  /** Extractor duct from the top of a tall sprite up through every wall tile above it. */
  private drawDuct(ctx: CanvasRenderingContext2D, x: number, y: number, spriteH: number) {
    let top = y;
    while (this.tileAt(x, top - 1)?.wall) top--;
    const from = top * TILE;
    const to = (y + 1) * TILE - spriteH; // where the sprite (hood) starts
    if (to <= from) return;
    const px = x * TILE;
    const cols: [number, string][] = [[5, TILE_PALETTE.o], [6, '#c9d1d4'], [7, '#8d969b'], [8, '#8d969b'], [9, '#8d969b'], [10, TILE_PALETTE.o]];
    for (const [cx, color] of cols) {
      ctx.fillStyle = color;
      ctx.fillRect(px + cx, from, 1, to - from);
    }
  }
}
