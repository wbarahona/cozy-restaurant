// Ties the simulation together: rivals, your hired chefs, and your branches
// while you're not in them.
import { sideOf, LOT_PRICE, type Street, type Side } from '../street/model';
import { PLAYER } from '../street/layout';
import type { Wallet } from '../kitchen/economy';
import { AVERAGE_PRICE } from '../kitchen/menu';
import { LifetimeStats, type DayStats } from '../game/stats';
import type { StationKind } from '../kitchen/menu';
import { CHEF_TIERS, SimKitchen, hallCount, kitchenCount, makeRivals, type Rival, type Tier } from './business';

export interface Chef {
  id: number;
  name: string;
  tier: Tier;
  /** Branch they work at, or null if not assigned. */
  branch: Side | null;
}

const NAMES = ['Doña Tere', 'Chepe', 'Toño', 'Lupe', 'Memo', 'Marta', 'Pancho', 'Chayo', 'Kike', 'Nena', 'Beto', 'Concha', 'Juancho', 'Mayra', 'Lito', 'Rosita'];

/** Chefs per kitchen lot in a branch. */
export const CHEFS_PER_KITCHEN = 2;

export class Game {
  readonly rivals: Rival[] = makeRivals();
  readonly chefs: Chef[] = [];
  /** The name of your glorieta (shown on the street). */
  restaurantName = 'Mi glorieta';
  /** Appliances in each branch's first kitchen, in the order they were installed. */
  appliances: Record<Side, StationKind[]> = { north: ['comal'], south: ['comal'] };
  /** Totals over every finished day. */
  readonly lifetime = new LifetimeStats();
  /** Your branches' simulated kitchens (used only while you're elsewhere). */
  readonly branchSims: Record<Side, SimKitchen> = { north: new SimKitchen(), south: new SimKitchen() };
  /** Next chef id (saved with the game). */
  nextId = 1;
  private readonly street: Street;
  private readonly purse: Wallet;
  /** Today so far (all branches). */
  readonly stats: DayStats;

  constructor(street: Street, purse: Wallet, stats: DayStats) {
    this.street = street;
    this.purse = purse;
    this.stats = stats;
  }

  rival(id: string) {
    return this.rivals.find((r) => r.id === id);
  }

  // ---------- Staff ----------

  hire(tier: Tier): Chef | null {
    const cost = CHEF_TIERS[tier].hire;
    if (this.purse.money < cost) return null;
    this.purse.money -= cost;
    const used = new Set(this.chefs.map((c) => c.name));
    const name = NAMES.find((n) => !used.has(n)) ?? `Chef ${this.nextId}`;
    const chef: Chef = { id: this.nextId++, name, tier, branch: null };
    this.chefs.push(chef);
    return chef;
  }

  fire(id: number) {
    const i = this.chefs.findIndex((c) => c.id === id);
    if (i >= 0) this.chefs.splice(i, 1);
  }

  /** How many chefs a branch has room for (2 per kitchen lot). */
  room(side: Side): number {
    return kitchenCount(this.street.lots, 'player', side) * CHEFS_PER_KITCHEN;
  }

  crew(side: Side): Tier[] {
    return this.chefs.filter((c) => c.branch === side).map((c) => c.tier);
  }

  /** Move a chef to a branch (or null). False if that branch is full or doesn't exist. */
  assign(id: number, side: Side | null): boolean {
    const chef = this.chefs.find((c) => c.id === id);
    if (!chef) return false;
    if (side && chef.branch !== side && this.crew(side).length >= this.room(side)) return false;
    chef.branch = side;
    return true;
  }

  get wages(): number {
    return this.chefs.reduce((s, c) => s + CHEF_TIERS[c.tier].wage, 0);
  }

  // ---------- Buyouts ----------

  /** You can make an offer once one of your lots touches one of theirs (same side of the road). */
  canBuyOut(rivalId: string): boolean {
    const lots = this.street.lots;
    return lots.some(
      (l) =>
        l.owner?.id === rivalId &&
        lots.some(
          (m) =>
            m.owner?.player &&
            sideOf(m.row) === sideOf(l.row) &&
            Math.abs(m.col - l.col) + Math.abs(m.row - l.row) === 1,
        ),
    );
  }

  /** What a rival thinks their business is worth: land, today's takings, and their crew. */
  value(r: Rival): number {
    const lots = this.street.lots.filter((l) => l.owner?.id === r.id).length;
    const crew = r.chefs.reduce((s, t) => s + CHEF_TIERS[t].hire, 0) / 2;
    return Math.round(lots * LOT_PRICE * 1.5 + r.sim.today.earned * 3 + crew);
  }

  /**
   * The rival weighs your offer. Doing worse than you today makes them keen to
   * sell; doing better makes them hold out. A lowball offends them for a day.
   */
  consider(r: Rival, offer: number, day: number): { answer: 'yes' | 'counter' | 'no' | 'sulking'; amount?: number } {
    if (r.sulkingUntilDay > day) return { answer: 'sulking' };
    const worth = this.value(r);
    const struggling = r.sim.today.earned < this.stats.earned;
    const ask = worth * (struggling ? 0.9 : 1.15);
    if (offer >= ask) return { answer: 'yes' };
    if (offer < worth * 0.5) {
      r.sulkingUntilDay = day + 1;
      return { answer: 'no' };
    }
    return { answer: 'counter', amount: Math.ceil((ask * 1.05) / 50) * 50 };
  }

  /** The rival sells: their lots become yours, they leave the street. */
  buyOut(r: Rival, price: number): boolean {
    if (this.purse.money < price) return false;
    this.purse.money -= price;
    for (const l of this.street.lots) {
      if (l.owner?.id !== r.id) continue;
      l.owner = PLAYER;
      const side = sideOf(l.row);
      // A first foothold on that side: their kitchen becomes the branch's first kitchen.
      if (this.street.origin[side] === undefined && l.kind === 'kitchen') this.street.origin[side] = l.col;
    }
    this.rivals.splice(this.rivals.indexOf(r), 1);
    return true;
  }

  /** Your takings today, for comparing with rivals. */
  get yourToday(): number {
    return this.stats.earned;
  }

  // ---------- Simulation ----------

  /** Advance everything that's simulated by `minutes` of in-game time. */
  tick(minutes: number, activeSide: Side) {
    const lots = this.street.lots;
    for (const r of this.rivals) r.sim.tick(minutes, r.chefs, hallCount(lots, r.id));

    for (const side of ['north', 'south'] as const) {
      if (side === activeSide || this.street.origin[side] === undefined) continue;
      const sim = this.branchSims[side];
      const before = sim.today.customers;
      const earned = sim.tick(minutes, this.crew(side), hallCount(lots, 'player', side));
      if (!earned) continue;
      const served = sim.today.customers - before;
      this.purse.money += earned;
      this.stats.served += served;
      this.stats.earned += earned;
      this.stats.tips += earned - served * AVERAGE_PRICE;
      const crew = this.crew(side);
      this.stats.review(2 + crew.reduce((s, t) => s + t, 0) / crew.length, served);
    }
  }

  /** Closing time: pay wages; returns the amount paid. */
  payWages(): number {
    const w = this.wages;
    this.purse.money -= w;
    return w;
  }

  newDay() {
    for (const r of this.rivals) r.sim.newDay();
    this.branchSims.north.newDay();
    this.branchSims.south.newDay();
  }
}
