// In-game time. The restaurant opens at 7:00 and closes at 22:00.
// One in-game minute lasts 2 real seconds, so a full day is 30 minutes.

export const OPEN = 7 * 60;
export const LAST_CALL = 21 * 60 + 30; // no new customers after this
export const CLOSE = 22 * 60;
export const SECONDS_PER_MINUTE = 2;

export class Clock {
  day = 1;
  /** Minutes since midnight. */
  minutes = OPEN;

  update(dt: number) {
    this.minutes = Math.min(CLOSE, this.minutes + dt / SECONDS_PER_MINUTE);
  }

  get closed() {
    return this.minutes >= CLOSE;
  }

  get lastCall() {
    return this.minutes >= LAST_CALL;
  }

  nextDay() {
    this.day++;
    this.minutes = OPEN;
  }

  /** "7:05 AM" */
  get time(): string {
    const m = Math.floor(this.minutes);
    const h24 = Math.floor(m / 60);
    const h = h24 % 12 || 12;
    return `${h}:${String(m % 60).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
  }
}
