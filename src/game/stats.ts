/** What happened today, for the end-of-day summary. */
export class DayStats {
  served = 0;
  earned = 0;
  tips = 0;
  burnt = 0;
  grumpy = 0;

  reset() {
    Object.assign(this, { served: 0, earned: 0, tips: 0, burnt: 0, grumpy: 0 });
  }
}
