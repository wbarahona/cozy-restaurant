// Prices and tips. Tweak freely.

/** Money is shared by all your branches. */
export interface Wallet {
  money: number;
}


/** Tip by how long the customer waited at their table, fastest first. */
const SPEED_TIPS: [withinSeconds: number, tip: number][] = [
  [30, 5],
  [60, 3],
  [Infinity, 1],
];

export interface Payment {
  price: number;
  tip: number;
  burnt: boolean;
  knockoff: boolean;
}

/** What a customer pays after eating. Burnt food or a knock-off still gets paid for, but no tip. */
export function paymentFor(waited: number, burnt: boolean, price: number, knockoff = false): Payment {
  const tip = burnt || knockoff ? 0 : SPEED_TIPS.find(([within]) => waited <= within)![1];
  return { price, tip, burnt, knockoff };
}

export const total = (p: Payment) => p.price + p.tip;
