// Kitchen state and rules. No drawing here: scenes read and change this,
// and it keeps ticking (food keeps cooking) whichever screen is open.
import { COOKABLES, DISHES, type CookId, type DishId, type IngredientId, type StationKind, isCooked } from './menu';

export const SLOTS_PER_STATION = 3;

/** Something cooking: which side is down, and seconds each side has cooked. */
export interface CookItem {
  id: CookId;
  down: 0 | 1;
  cook: [number, number];
}

/** One burner / griddle spot / fryer basket. The stove needs a pan first. */
export interface Slot {
  pan: boolean;
  item: CookItem | null;
}

export interface Station {
  x: number;
  y: number;
  kind: StationKind;
  slots: Slot[];
}

export interface Counter {
  x: number;
  y: number;
  /** The dish being assembled here (null = nothing chosen yet). */
  dish: DishId | null;
  /** How many of its steps are on the plate. */
  placed: number;
  burnt: boolean;
}

/** A finished plate, in the chef's hands or being eaten. */
export interface Plate {
  dish: DishId;
  burnt: boolean;
}

const sideTime = (i: CookItem) => COOKABLES[i.id].done;
const burnTime = (i: CookItem) => COOKABLES[i.id].burn;
const sides = (i: CookItem) => COOKABLES[i.id].sides;

export const sideDone = (i: CookItem, side: 0 | 1) => i.cook[side] >= sideTime(i);
export const itemDone = (i: CookItem) => sideDone(i, 0) && (sides(i) === 1 || sideDone(i, 1));
export const itemBurnt = (i: CookItem) => i.cook[0] >= burnTime(i) || i.cook[1] >= burnTime(i);
/** Food comes off once it's cooked (both sides if it has two) — or burnt anyway. */
export const canPull = (s: Slot) => !!s.item && (itemDone(s.item) || itemBurnt(s.item));
/** Cooked side down, raw side up: time to flip. */
export const wantsFlip = (i: CookItem) => sides(i) === 2 && sideDone(i, i.down) && !sideDone(i, i.down === 0 ? 1 : 0);
/** 0..1+ how cooked the side facing up looks (for colours). */
export const cookLevel = (i: CookItem, side: 0 | 1) => i.cook[side] / sideTime(i);

export const nextStep = (c: Counter): IngredientId | undefined => (c.dish ? DISHES[c.dish].steps[c.placed] : undefined);
export const dishComplete = (c: Counter) => !!c.dish && c.placed === DISHES[c.dish].steps.length;

/** Map characters for each station. */
export const STATION_CHAR: Record<StationKind, string> = { estufa: 'G', comal: 'M', freidora: 'R' };

interface Positioned {
  x: number;
  y: number;
}

const key = (x: number, y: number) => `${x},${y}`;

export class Kitchen {
  readonly stations = new Map<string, Station>();
  readonly counters = new Map<string, Counter>();
  /** Cooked items waiting to go on a plate (shared by all counters). */
  readonly ready = new Map<CookId, { burnt: boolean }[]>();
  /** What the chef is carrying. */
  holding: Plate | null = null;

  constructor(map?: { positionsOf(ch: string): Positioned[] }) {
    if (map) this.sync(map);
  }

  /** Add stations/counters for new ones on the map, keeping existing ones as they are. */
  sync(map: { positionsOf(ch: string): Positioned[] }) {
    for (const kind of Object.keys(STATION_CHAR) as StationKind[]) {
      for (const { x, y } of map.positionsOf(STATION_CHAR[kind])) {
        if (this.stations.has(key(x, y))) continue;
        const slots = Array.from({ length: SLOTS_PER_STATION }, () => ({ pan: false, item: null }));
        this.stations.set(key(x, y), { x, y, kind, slots });
      }
    }
    const counters = map.positionsOf('C');
    for (const { x, y } of counters) {
      if (!this.counters.has(key(x, y))) this.counters.set(key(x, y), { x, y, dish: null, placed: 0, burnt: false });
    }
    // A counter replaced by a new appliance goes away.
    const still = new Set(counters.map(({ x, y }) => key(x, y)));
    for (const k of [...this.counters.keys()]) if (!still.has(k)) this.counters.delete(k);
  }

  stationAt(x: number, y: number) {
    return this.stations.get(key(x, y));
  }
  counterAt(x: number, y: number) {
    return this.counters.get(key(x, y));
  }

  update(dt: number) {
    for (const st of this.stations.values()) {
      for (const s of st.slots) {
        if (s.item) s.item.cook[s.item.down] = Math.min(s.item.cook[s.item.down] + dt, 99);
      }
    }
  }

  /** Something is burning somewhere: smoke + fire alarm. */
  get burning(): boolean {
    for (const st of this.stations.values()) {
      if (st.slots.some((s) => s.item && itemBurnt(s.item))) return true;
    }
    return false;
  }

  readyCount(id: CookId) {
    return this.ready.get(id)?.length ?? 0;
  }

  flip(s: Slot) {
    if (s.item && sides(s.item) === 2) s.item.down = s.item.down === 0 ? 1 : 0;
  }

  /** Move finished food from a slot to the "ready" pile. */
  pull(s: Slot): boolean {
    if (!canPull(s)) return false;
    const item = s.item!;
    const pile = this.ready.get(item.id) ?? [];
    pile.push({ burnt: itemBurnt(item) });
    this.ready.set(item.id, pile);
    s.item = null;
    s.pan = false;
    return true;
  }

  /** Start a dish on a counter. */
  choose(c: Counter, dish: DishId) {
    Object.assign(c, { dish, placed: 0, burnt: false });
  }

  /** Try to add an ingredient to a counter's plate. False if it's not the next one (or none cooked). */
  add(c: Counter, id: IngredientId): boolean {
    if (id !== nextStep(c)) return false;
    if (isCooked(id)) {
      const item = this.ready.get(id)?.shift();
      if (!item) return false;
      if (item.burnt) c.burnt = true;
    }
    c.placed++;
    return true;
  }

  /** Finished plate goes into the chef's hands. */
  serve(c: Counter): boolean {
    if (!dishComplete(c) || this.holding) return false;
    this.holding = { dish: c.dish!, burnt: c.burnt };
    Object.assign(c, { dish: null, placed: 0, burnt: false });
    return true;
  }
}
