/** What happened today, for the end-of-day summary. */
export class DayStats {
  served = 0;
  earned = 0;
  tips = 0;
  burnt = 0;
  grumpy = 0;
  wages = 0;
  /** Chompr reviews left today (1–5 stars each). */
  reviews = 0;
  reviewStars = 0;

  review(stars: number, count = 1) {
    this.reviews += count;
    this.reviewStars += stars * count;
  }

  /** Average Chompr rating today (0 if nobody reviewed yet). */
  get rating(): number {
    return this.reviews ? this.reviewStars / this.reviews : 0;
  }

  reset() {
    Object.assign(this, { served: 0, earned: 0, tips: 0, burnt: 0, grumpy: 0, wages: 0, reviews: 0, reviewStars: 0 });
  }
}

/** Totals across every finished day. */
export class LifetimeStats {
  days = 0;
  served = 0;
  earned = 0;
  tips = 0;
  burnt = 0;
  grumpy = 0;
  wages = 0;
  /** Best single day's profit. */
  bestDay = 0;
  reviews = 0;
  reviewStars = 0;

  get rating(): number {
    return this.reviews ? this.reviewStars / this.reviews : 0;
  }

  /** Fold a finished day into the totals. */
  addDay(d: DayStats) {
    this.days++;
    this.served += d.served;
    this.earned += d.earned;
    this.tips += d.tips;
    this.burnt += d.burnt;
    this.grumpy += d.grumpy;
    this.wages += d.wages;
    this.bestDay = Math.max(this.bestDay, d.earned - d.wages);
    this.reviews += d.reviews;
    this.reviewStars += d.reviewStars;
  }
}
