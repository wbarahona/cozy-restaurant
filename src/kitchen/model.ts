// Kitchen state and rules. No drawing here: scenes read and change this,
// and it keeps ticking (patties keep cooking) whichever screen is open.

export const SIDE_TIME = 5; // seconds to cook one side
export const BURN_TIME = 13; // a side burns after this many seconds
export const BURNERS_PER_STOVE = 3;

/** Burger layers, bottom to top. This is also the order they must be stacked. */
export const LAYERS = ['bottomBun', 'patty', 'cheese', 'lettuce', 'tomato', 'sauce', 'topBun'] as const;
export type Layer = (typeof LAYERS)[number];

export interface Patty {
  /** Which side faces the pan (0 or 1). Tapping flips it. */
  down: 0 | 1;
  /** Seconds each side has spent on the heat. */
  cook: [number, number];
}

export interface Burner {
  pan: boolean;
  patty: Patty | null;
}

export interface Stove {
  x: number;
  y: number;
  burners: Burner[];
}

export interface Counter {
  x: number;
  y: number;
  /** Layers placed so far (always a prefix of LAYERS). */
  stack: Layer[];
  burnt: boolean;
}

export interface Burger {
  burnt: boolean;
}

export const sideDone = (p: Patty, side: 0 | 1) => p.cook[side] >= SIDE_TIME;
export const pattyDone = (p: Patty) => sideDone(p, 0) && sideDone(p, 1);
export const pattyBurnt = (p: Patty) => p.cook[0] >= BURN_TIME || p.cook[1] >= BURN_TIME;
/** Pans come off only when both sides are cooked (or it's burnt anyway). */
export const canPullPan = (b: Burner) => !!b.patty && (pattyDone(b.patty) || pattyBurnt(b.patty));
/** Cooked side down, raw side up: time to flip. */
export const wantsFlip = (p: Patty) => sideDone(p, p.down) && !sideDone(p, p.down === 0 ? 1 : 0);

export const nextLayer = (c: Counter): Layer | undefined => LAYERS[c.stack.length];
export const burgerComplete = (c: Counter) => c.stack.length === LAYERS.length;

interface Positioned {
  x: number;
  y: number;
}

const key = (x: number, y: number) => `${x},${y}`;

export class Kitchen {
  readonly stoves = new Map<string, Stove>();
  readonly counters = new Map<string, Counter>();
  /** Cooked patties waiting to go into a burger (shared by all counters). */
  readonly readyPatties: { burnt: boolean }[] = [];
  /** Burgers set down on tables, by table tile. */
  readonly tables = new Map<string, Burger>();
  /** What the chef is carrying. */
  holding: Burger | null = null;
  /** The restaurant's money. */
  money = 0;

  constructor(map?: { positionsOf(ch: string): Positioned[] }) {
    if (map) this.sync(map);
  }

  /** Add stations for new stoves/counters on the map, keeping existing ones as they are. */
  sync(map: { positionsOf(ch: string): Positioned[] }) {
    for (const { x, y } of map.positionsOf('G')) {
      if (this.stoves.has(key(x, y))) continue;
      const burners = Array.from({ length: BURNERS_PER_STOVE }, () => ({ pan: false, patty: null }));
      this.stoves.set(key(x, y), { x, y, burners });
    }
    for (const { x, y } of map.positionsOf('C')) {
      if (!this.counters.has(key(x, y))) this.counters.set(key(x, y), { x, y, stack: [], burnt: false });
    }
  }

  stoveAt(x: number, y: number) {
    return this.stoves.get(key(x, y));
  }
  counterAt(x: number, y: number) {
    return this.counters.get(key(x, y));
  }
  tableBurger(x: number, y: number) {
    return this.tables.get(key(x, y));
  }
  setTableBurger(x: number, y: number, burger: Burger) {
    this.tables.set(key(x, y), burger);
  }
  takeTableBurger(x: number, y: number): Burger | undefined {
    const b = this.tables.get(key(x, y));
    this.tables.delete(key(x, y));
    return b;
  }

  update(dt: number) {
    for (const stove of this.stoves.values()) {
      for (const b of stove.burners) {
        if (b.patty) b.patty.cook[b.patty.down] = Math.min(b.patty.cook[b.patty.down] + dt, 99);
      }
    }
  }

  /** Something is burning on a stove: smoke + fire alarm. */
  get burning(): boolean {
    for (const stove of this.stoves.values()) {
      if (stove.burners.some((b) => b.patty && pattyBurnt(b.patty))) return true;
    }
    return false;
  }

  flip(b: Burner) {
    if (b.patty) b.patty.down = b.patty.down === 0 ? 1 : 0;
  }

  /** Move a finished pan's patty to the "ready" pile. */
  pullPan(b: Burner): boolean {
    if (!canPullPan(b)) return false;
    this.readyPatties.push({ burnt: pattyBurnt(b.patty!) });
    b.pan = false;
    b.patty = null;
    return true;
  }

  /** Try to add a layer to a counter's burger. False if it's not the next one. */
  addLayer(c: Counter, layer: Layer): boolean {
    if (layer !== nextLayer(c)) return false;
    if (layer === 'patty') {
      const p = this.readyPatties.shift();
      if (!p) return false;
      c.burnt = p.burnt;
    }
    c.stack.push(layer);
    return true;
  }

  /** Finished burger goes into the chef's hands. */
  serve(c: Counter): boolean {
    if (!burgerComplete(c) || this.holding) return false;
    this.holding = { burnt: c.burnt };
    c.stack = [];
    c.burnt = false;
    return true;
  }
}
