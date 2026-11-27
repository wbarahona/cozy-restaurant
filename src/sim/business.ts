// Simulated restaurants: rivals all day, and your branches while you're not
// in them. No graphics: customers and money accrue from chef capacity and
// how many dining halls there are.
import type { Lot } from '../street/layout';
import type { Side } from '../street/model';
import { BURGER_PRICE } from '../kitchen/economy';

export type Tier = 1 | 2 | 3;

export interface TierInfo {
  hire: number;
  wage: number; // per day
  perHour: number; // burgers cooked per in-game hour
  tip: number; // average tip per burger
}

export const CHEF_TIERS: Record<Tier, TierInfo> = {
  1: { hire: 400, wage: 30, perHour: 3, tip: 1 },
  2: { hire: 1200, wage: 60, perHour: 5, tip: 3 },
  3: { hire: 3000, wage: 120, perHour: 8, tip: 5 },
};

export const stars = (tier: number) => '★'.repeat(tier);

/** How many customers one dining hall brings in per in-game hour. */
const DEMAND_PER_HALL = 4;

export interface Ledger {
  customers: number;
  earned: number;
}

/**
 * One simulated restaurant (or branch). Call `tick` with in-game minutes;
 * it serves whole customers as capacity and demand allow.
 */
export class SimKitchen {
  today: Ledger = { customers: 0, earned: 0 };
  private carry = 0; // fraction of a customer in progress

  /** Serve customers for `minutes` with these chefs and this many dining halls. Returns money earned. */
  tick(minutes: number, chefs: Tier[], halls: number): number {
    if (!chefs.length || !halls) return 0;
    const capacity = chefs.reduce((s, t) => s + CHEF_TIERS[t].perHour, 0);
    const rate = Math.min(capacity, halls * DEMAND_PER_HALL); // customers per hour
    this.carry += (rate * minutes) / 60;
    let earned = 0;
    while (this.carry >= 1) {
      this.carry -= 1;
      // Each customer is served by one of the chefs, weighted by how much they cook.
      let pick = Math.random() * capacity;
      const chef = chefs.find((t) => (pick -= CHEF_TIERS[t].perHour) < 0) ?? chefs[0];
      earned += BURGER_PRICE + CHEF_TIERS[chef].tip;
      this.today.customers++;
    }
    this.today.earned += earned;
    return earned;
  }

  newDay() {
    this.today = { customers: 0, earned: 0 };
    this.carry = 0;
  }
}

/** Average star tier, as a 0–5 rating (★ ≈ 3.0, ★★ ≈ 4.0, ★★★ ≈ 5.0). */
export function rating(chefs: Tier[]): number {
  if (!chefs.length) return 0;
  return 2 + chefs.reduce((s, t) => s + t, 0) / chefs.length;
}

export interface Rival {
  id: string;
  chefs: Tier[];
  sim: SimKitchen;
  /** Won't take offers again until tomorrow after an insulting one. */
  sulkingUntilDay: number;
}

/** The rivals' starting crews. */
export function makeRivals(): Rival[] {
  const r = (id: string, chefs: Tier[]): Rival => ({ id, chefs, sim: new SimKitchen(), sulkingUntilDay: 0 });
  return [r('pollos', [3, 2]), r('tacos', [2]), r('dogs', [1, 1])];
}

/** Dining halls a given owner has (on one side, if given). */
export function hallCount(lots: Lot[], ownerId: string, side?: Side): number {
  return lots.filter(
    (l) => l.owner?.id === ownerId && l.kind === 'messhall' && (!side || (l.row < 2) === (side === 'north')),
  ).length;
}

export function kitchenCount(lots: Lot[], ownerId: string, side: Side): number {
  return lots.filter((l) => l.owner?.id === ownerId && l.kind === 'kitchen' && (l.row < 2) === (side === 'north')).length;
}
