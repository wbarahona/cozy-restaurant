// Builds the inside of the restaurant from the lots the player owns.
// Every street column becomes 7 tiles wide, so a tile's x never changes
// when you buy more lots (nothing on the map shifts around).
import type { MapData } from './tilemap';
import { COLUMNS, type Lot } from '../street/layout';
import type { Side } from '../street/model';
import type { StationKind } from '../kitchen/menu';

export const BLOCK_W = 7;

// Back row (behind the street row): 5 rows tall.
const FIRST_KITCHEN_WALLS = ['XXXXXXX', 'XXXXXXX'];
const KITCHEN = ['XXXXXXX', 'XXXXXXX', 'CCCCCCC', ',,,,,,,', ',,,,,,,'];
const BACK_HALL = ['WwWWwWW', 'WWWWWWW', '.......', '[T].[T]', '.......'];
// Street row: 6 rows tall, entrance mat at the bottom.
const FRONT_HALL = ['P.....P', '[T].[T]', '.......', '[T].[T]', '.......', '..EEE..'];

const VOID = '#'.repeat(BLOCK_W);

const STATION_TILE = { comal: 'M', estufa: 'G', freidora: 'R' } as const;

/**
 * The first kitchen's station row: the fridge, then each appliance you've
 * installed (in order), then counters. `keepFree` columns stay walkable
 * (under the kitchen door on the south side).
 */
function stationRow(appliances: StationKind[], keepFree = -1): string {
  const row = ['F'];
  const queue = appliances.map((a) => STATION_TILE[a]);
  for (let i = 1; i < BLOCK_W; i++) row.push(i === keepFree ? ',' : (queue.shift() ?? 'C'));
  return row.join('');
}

// South side of the street. The camera still looks north, so here the street
// is at the top: the dining hall (with its front door in its top wall) sits
// above the kitchen. The kitchen's far wall is nearest the camera, so hidden.
const S_FRONT_HALL = ['WwWWwWW', 'WWWOWWW', 'P.EEE.P', '[T].[T]', '.......', '[T].[T]'];

const S_KITCHEN = ['CCC,CCC', ',,,,,,,', ',,,,,,,', ',,,,,,,', ',,,,,,,'];
const S_BACK_HALL = ['.......', '[T].[T]', '.......', '[T].[T]', '.......'];

/** South side: the row between the dining hall above and the back block below. */
function southDivider(front: Lot | undefined, back: Lot | undefined): string {
  if (!front) return back ? (back.kind === 'kitchen' ? 'XXXXXXX' : 'WWWWWWW') : VOID;
  if (back?.kind === 'kitchen') return 'XXXkXXX'; // kitchen-tiled wall with a door
  if (back?.kind === 'messhall') return '.......'; // one open dining room
  return VOID; // the near side of the building: hidden
}

function buildSouth(lots: Lot[], firstKitchenCol: number, appliances: StationKind[]): MapData {
  const mine = (col: number, row: number) => lots.find((l) => l.col === col && l.row === row && l.owner?.player);
  const rows: string[] = Array.from({ length: 6 + 1 + 5 }, () => '');
  for (let col = 0; col < COLUMNS; col++) {
    const front = mine(col, 2);
    const back = mine(col, 3);
    const top = front ? S_FRONT_HALL : Array(6).fill(VOID);
    const bottom =
      back?.kind === 'kitchen'
        ? col === firstKitchenCol
          ? [stationRow(appliances, 3), ',,,,,,,', ',,,,,,,', ',,,,,,,', ',,,,,,,']
          : S_KITCHEN
        : back?.kind === 'messhall'
          ? S_BACK_HALL
          : Array(5).fill(VOID);
    let mid = southDivider(front, back);
    let back5 = bottom;

    // A back-row dining hall beside a kitchen: partition down its edge, with a
    // doorway on a floor row, running up to the top of the kitchen's wall.
    if (back?.kind === 'messhall') {
      const edges: [number, string, string, string][] = []; // [column, wall, doorway, capped top]
      if (mine(col - 1, 3)?.kind === 'kitchen') edges.push([0, '|', '/', '<']);
      if (mine(col + 1, 3)?.kind === 'kitchen') edges.push([BLOCK_W - 1, '!', '?', '>']);
      const put = (s: string, e: number, c: string) => s.slice(0, e) + c + s.slice(e + 1);
      back5 = bottom.map((r, i) => edges.reduce((s, [e, wall, door]) => put(s, e, i === 2 ? door : wall), r));
      if (mid === '.......') for (const [e, , , end] of edges) mid = put(mid, e, end);
    }

    [...top, mid, ...back5].forEach((r, i) => (rows[i] += r));
  }
  return { name: 'branch south', rows };
}

/** The row between the back block and the street block of one column. */
function divider(back: Lot | undefined, front: Lot | undefined): string {
  if (!back && !front) return VOID;
  if (back?.kind === 'messhall' && front) return '.......'; // one open dining room
  if (back?.kind === 'kitchen' && front) return 'WWWKWWW'; // kitchen door
  return 'WWWWWWW'; // outside wall
}

/** Interior of the player's branch on one side of the street. */
export function buildInterior(lots: Lot[], side: Side, firstKitchenCol: number, appliances: StationKind[]): MapData {
  if (side === 'south') return buildSouth(lots, firstKitchenCol, appliances);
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
          ? [...FIRST_KITCHEN_WALLS, stationRow(appliances), ',,,,,,,', ',,,,,,,']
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
export function ownedSpan(lots: Lot[], side: Side): { from: number; to: number } {
  const cols = lots.filter((l) => l.owner?.player && (l.row < 2) === (side === 'north')).map((l) => l.col);
  return { from: Math.min(...cols) * BLOCK_W, to: (Math.max(...cols) + 1) * BLOCK_W };
}
