// Grid pathfinding (breadth-first search, 4 directions).
// Small maps like ours make BFS instant and always finds the shortest walk.

export interface Pt {
  x: number;
  y: number;
}

export interface Route {
  /** Tiles to step through, excluding the start tile. */
  path: Pt[];
  /** Tile to face on arrival (the tapped object), if any. */
  face: Pt | null;
}

const DIRS: readonly Pt[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

/**
 * Route from `from` toward a tapped tile.
 * - Tapped a free tile: walk onto it.
 * - Tapped something solid (table, stove, wall...): walk to the closest free
 *   tile next to it and face it. If nothing next to it is reachable, get as
 *   close as possible.
 * Returns null only if the start itself is boxed in and nothing is reachable.
 */
export function planRoute(
  from: Pt,
  tap: Pt,
  width: number,
  height: number,
  blocked: (x: number, y: number) => boolean,
): Route | null {
  const idx = (x: number, y: number) => y * width + x;
  const dist = new Int32Array(width * height).fill(-1);
  const prev = new Int32Array(width * height).fill(-1);

  const queue: number[] = [idx(from.x, from.y)];
  dist[queue[0]] = 0;

  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const cx = cur % width;
    const cy = (cur - cx) / width;
    for (const d of DIRS) {
      const nx = cx + d.x;
      const ny = cy + d.y;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = idx(nx, ny);
      if (dist[n] !== -1 || blocked(nx, ny)) continue;
      dist[n] = dist[cur] + 1;
      prev[n] = cur;
      queue.push(n);
    }
  }

  const tapFree = !blocked(tap.x, tap.y);
  let best = -1;

  if (tapFree && dist[idx(tap.x, tap.y)] !== -1) {
    best = idx(tap.x, tap.y);
  } else {
    // Score each reachable tile: being next to the tap wins, then closeness
    // to the tap, then shortest walk.
    let bestScore = Infinity;
    for (const i of queue) {
      const x = i % width;
      const y = (i - x) / width;
      const manhattan = Math.abs(x - tap.x) + Math.abs(y - tap.y);
      const score = (manhattan === 1 ? 0 : manhattan * 1000) + dist[i];
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
  }
  if (best === -1) return null;

  const path: Pt[] = [];
  for (let i = best; i !== idx(from.x, from.y); i = prev[i]) {
    const x = i % width;
    path.push({ x, y: (i - x) / width });
  }
  path.reverse();

  const end = path.at(-1) ?? from;
  const adjacent = Math.abs(end.x - tap.x) + Math.abs(end.y - tap.y) === 1;
  return { path, face: !tapFree && adjacent ? tap : null };
}
