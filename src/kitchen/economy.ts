// Prices and tips. Tweak freely.

/** Money is shared by all your branches. */
export interface Wallet {
  money: number;
}

export const BURGER_PRICE = 10;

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
}

/** What a customer pays after eating. Burnt food still gets paid for, but no tip. */
export function paymentFor(waited: number, burnt: boolean): Payment {
  const tip = burnt ? 0 : SPEED_TIPS.find(([within]) => waited <= within)![1];
  return { price: BURGER_PRICE, tip, burnt };
}

export const total = (p: Payment) => p.price + p.tip;
