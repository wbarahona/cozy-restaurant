// Builds the inside of the restaurant from the lots the player owns.
// Every street column becomes 7 tiles wide, so a tile's x never changes
// when you buy more lots (nothing on the map shifts around).
import type { MapData } from './tilemap';
import { COLUMNS, type Lot } from '../street/layout';

export const BLOCK_W = 7;

// Back row (behind the street row): 5 rows tall.
const FIRST_KITCHEN = ['XXXXXXX', 'XXXXXXX', 'FGCCCCC', ',,,,,,,', ',,,,,,,'];
const KITCHEN = ['XXXXXXX', 'XXXXXXX', 'CCCCCCC', ',,,,,,,', ',,,,,,,'];
const BACK_HALL = ['WWwWWwW', 'WWWWWWW', '.......', '[T].[T]', '.......'];
// Street row: 6 rows tall, entrance mat at the bottom.
const FRONT_HALL = ['P.....P', '[T].[T]', '.......', '[T].[T]', '.......', '..EEE..'];

const VOID = '#'.repeat(BLOCK_W);

/** The row between the back block and the street block of one column. */
function divider(back: Lot | undefined, front: Lot | undefined): string {
  if (!back && !front) return VOID;
  if (back?.kind === 'messhall' && front) return '.......'; // one open dining room
  if (back?.kind === 'kitchen' && front) return 'WWWKWWW'; // kitchen door
  return 'WWWWWWW'; // outside wall
}

/** Interior for the player's side of the street north of the road. */
export function buildInterior(lots: Lot[], firstKitchenCol: number): MapData {
  const mine = (col: number, row: number) => lots.find((l) => l.col === col && l.row === row && l.owner?.player);
  const rows: string[] = Array.from({ length: 5 + 1 + 6 }, () => '');

  for (let col = 0; col < COLUMNS; col++) {
    const back = mine(col, 0);
    const front = mine(col, 1);
    // Partition pieces per edge: [column, top (through the back wall), wall, doorway, wall end].
    const edges: [number, string, string, string, string][] = [];
    let top =
      back?.kind === 'kitchen'
        ? col === firstKitchenCol
          ? FIRST_KITCHEN
          : KITCHEN
        : back?.kind === 'messhall'
          ? BACK_HALL
          : Array(5).fill(VOID);

    // A back-row dining hall beside a kitchen gets a partition wall on that
    // edge, from the back wall down, with a doorway on the bottom floor row.
    if (back?.kind === 'messhall') {
      // The wall hugs the kitchen side.
      if (mine(col - 1, 0)?.kind === 'kitchen') edges.push([0, '{', '|', '/', '(']);
      if (mine(col + 1, 0)?.kind === 'kitchen') edges.push([BLOCK_W - 1, '}', '!', '?', ')']);
      const cellFor = (i: number, [, topCell, wall, door]: (typeof edges)[number]) =>
        i < 2 ? topCell : i === 4 ? door : wall;
      top = top.map((r, i) => edges.reduce((s, edge) => s.slice(0, edge[0]) + cellFor(i, edge) + s.slice(edge[0] + 1), r));
    }

    // The kitchen's front wall carries on under the partition, closing the corner.
    let mid = divider(back, front);
    if (mid === '.......') for (const [e, , , , end] of edges) mid = mid.slice(0, e) + end + mid.slice(e + 1);

    const bottom = front ? FRONT_HALL : Array(6).fill(VOID);
    [...top, mid, ...bottom].forEach((r, i) => (rows[i] += r));
  }
  return { name: 'restaurant', rows };
}

/** Pixel span (in tiles) of the owned columns, for the camera. */
export function ownedSpan(lots: Lot[]): { from: number; to: number } {
  const cols = lots.filter((l) => l.owner?.player && l.row < 2).map((l) => l.col);
  return { from: Math.min(...cols) * BLOCK_W, to: (Math.max(...cols) + 1) * BLOCK_W };
}
