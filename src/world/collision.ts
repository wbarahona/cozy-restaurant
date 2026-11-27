import type { TileMap } from './tilemap';
import { planRoute, type Pt, type Route } from './pathfind';

/** Anything standing on a tile that others can't walk through (chef, customers...). */
export interface Occupant {
  x: number;
  y: number;
}

/**
 * Who/what blocks movement: solid map tiles (walls, tables, counters...)
 * plus people standing on tiles.
 */
export class Collision {
  private map: TileMap;
  private readonly occupants = new Set<Occupant>();

  constructor(map: TileMap) {
    this.map = map;
  }

  /** Swap in a rebuilt map (the restaurant grew). */
  setMap(map: TileMap) {
    this.map = map;
  }

  add(o: Occupant) {
    this.occupants.add(o);
  }

  remove(o: Occupant) {
    this.occupants.delete(o);
  }

  isOccupied(x: number, y: number, self?: Occupant): boolean {
    for (const o of this.occupants) {
      if (o !== self && o.x === x && o.y === y) return true;
    }
    return false;
  }

  /** Can `self` step onto this tile right now? */
  canEnter(x: number, y: number, self?: Occupant): boolean {
    return !this.map.isSolid(x, y) && !this.isOccupied(x, y, self);
  }

  /**
   * Plan around people if possible. If people wall off the way (e.g. someone
   * standing in the doorway), plan through them instead; the walker waits
   * at the blocked step until they move.
   */
  route(self: Occupant, tap: Pt): Route | null {
    const { width, height } = this.map;
    const from = { x: self.x, y: self.y };
    const reaches = (r: Route | null) => {
      if (!r) return false;
      const end = r.path.at(-1) ?? from;
      return r.face !== null || (end.x === tap.x && end.y === tap.y);
    };

    const aroundPeople = planRoute(from, tap, width, height, (x, y) => !this.canEnter(x, y, self));
    if (reaches(aroundPeople)) return aroundPeople;

    // A tapped person still counts as solid, so we walk up to them, not onto them.
    const throughPeople = planRoute(
      from,
      tap,
      width,
      height,
      (x, y) => this.map.isSolid(x, y) || (x === tap.x && y === tap.y && this.isOccupied(x, y, self)),
    );
    return reaches(throughPeople) ? throughPeople : aroundPeople;
  }
}
