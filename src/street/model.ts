// Who owns which lot, and the rules for buying more.
import { makeLots, PLAYER, type BlockKind, type Lot } from './layout';

export const LOT_PRICE = 500;
/** First foothold across the street: a kitchen + dining hall in one column. */
export const PAIR_PRICE = 1000;

export type Offer =
  | { kind: 'single'; lot: Lot; price: number; options: BlockKind[] }
  | { kind: 'pair'; lots: [back: Lot, street: Lot]; price: number };

export type Side = 'north' | 'south';

export const sideOf = (row: number): Side => (row < 2 ? 'north' : 'south');
const isNorth = (row: number) => row < 2;
const streetRow = (north: boolean) => (north ? 1 : 2);
const backRow = (north: boolean) => (north ? 0 : 3);

export class Street {
  readonly lots: Lot[] = makeLots();
  /** Column where each branch started (its first kitchen, with the stove). */
  readonly origin: Partial<Record<Side, number>> = { north: 3 };

  lot(col: number, row: number) {
    return this.lots.find((l) => l.col === col && l.row === row);
  }

  /** Neighbours on the same side of the road (never across it). */
  private neighbours(lot: Lot): Lot[] {
    const north = isNorth(lot.row);
    return [
      [lot.col - 1, lot.row],
      [lot.col + 1, lot.row],
      [lot.col, lot.row - 1],
      [lot.col, lot.row + 1],
    ]
      .map(([c, r]) => this.lot(c, r))
      .filter((l): l is Lot => !!l && isNorth(l.row) === north);
  }

  /** What buying this empty lot would mean, or why it can't be bought. */
  offer(lot: Lot): Offer | { error: string } {
    const north = isNorth(lot.row);
    const mineHere = this.lots.some((l) => l.owner?.player && isNorth(l.row) === north);

    if (!mineHere) {
      // New side of the street: needs a whole column, kitchen behind a dining hall.
      const back = this.lot(lot.col, backRow(north))!;
      const front = this.lot(lot.col, streetRow(north))!;
      if (back.owner || front.owner) return { error: 'Enfrente necesitás 2 lotes libres en la misma columna' };
      // Keep at least one empty lot between your new branch and any rival.
      const tooClose = this.lots.some((l) => l.owner && !l.owner.player && isNorth(l.row) === north && Math.abs(l.col - lot.col) < 2);
      if (tooClose) return { error: 'Dejá al menos un lote libre junto a la competencia' };
      return { kind: 'pair', lots: [back, front], price: PAIR_PRICE };
    }

    const near = this.neighbours(lot).filter((l) => l.owner?.player);
    if (!near.length) return { error: 'Tiene que estar pegado a tu negocio' };

    // Kitchens only in the back row. A back-row dining hall needs a dining
    // hall next to it, so customers can walk in from the street.
    if (lot.row === streetRow(north)) return { kind: 'single', lot, price: LOT_PRICE, options: ['messhall'] };
    const options: BlockKind[] = ['kitchen'];
    if (near.some((l) => l.kind === 'messhall')) options.push('messhall');
    return { kind: 'single', lot, price: LOT_PRICE, options };
  }

  buy(offer: Offer, kind?: BlockKind) {
    if (offer.kind === 'pair') {
      Object.assign(offer.lots[0], { owner: PLAYER, kind: 'kitchen' });
      Object.assign(offer.lots[1], { owner: PLAYER, kind: 'messhall' });
      this.origin[sideOf(offer.lots[0].row)] = offer.lots[0].col;
    } else {
      Object.assign(offer.lot, { owner: PLAYER, kind: kind ?? offer.options[0] });
    }
  }
}
