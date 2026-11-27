import type { Pt } from '../world/pathfind';
import type { Burger } from '../kitchen/model';
import { paymentFor, type Payment } from '../kitchen/economy';
import { personSprites, randomLook, type PersonSprites } from './customerSprites';
import { Walker, type Dir, type Navigator } from './walker';

/** How long a customer waits for food before leaving grumpy (seconds). */
export const PATIENCE = 90;
/** In the last stretch of waiting the order bubble starts flashing. */
export const IMPATIENT_AT = PATIENCE - 20;
const EAT_TIME = 4;
const MOOD_TIME = 1.6;

export interface Seat extends Pt {
  /** Direction the customer faces when seated (toward the table). */
  face: Dir;
  table: Pt;
}

type State = 'entering' | 'seated' | 'eating' | 'leaving' | 'exiting' | 'gone';

/**
 * A customer's day: walk in through the entrance, sit at their seat, wait
 * for a burger on their table, eat, walk back out.
 */
export class Customer {
  readonly walker: Walker;
  readonly sprites: PersonSprites;
  readonly seat: Seat;
  state: State = 'entering';
  /** Seconds spent seated waiting for food. */
  waited = 0;
  mood: 'happy' | 'grumpy' | null = null;
  moodTimer = 0;
  burger: Burger | null = null;
  /** Called when the customer pays, right after finishing their food. */
  onPay: ((payment: Payment) => void) | null = null;
  /** Called when the customer gives up waiting. */
  onGrumpy: (() => void) | null = null;

  private readonly door: Pt;
  /** Which way is out through the entrance (down on the north side, up on the south). */
  private readonly outward: Dir;
  private timer = 0;

  constructor(seat: Seat, door: Pt, nav: Navigator, outward: Dir = 'down') {
    this.seat = seat;
    this.door = door;
    this.outward = outward;
    this.sprites = personSprites(randomLook());
    this.walker = new Walker(door.x, door.y, this.sprites.walk, nav);
    this.walker.enterFrom(door.x, door.y + (outward === 'down' ? 1 : -1)); // step in through the entrance
    this.walker.onArrive = () => this.arrived();
    this.walker.goTo(seat.x, seat.y);
  }

  get seated() {
    return this.state === 'seated' || this.state === 'eating';
  }

  get waitingForFood() {
    return this.state === 'seated';
  }

  /** A burger reached this customer's table. */
  serve(burger: Burger) {
    this.burger = burger;
    this.state = 'eating';
    this.timer = EAT_TIME;
  }

  private arrived() {
    const w = this.walker;
    if (this.state === 'entering') {
      if (w.x === this.seat.x && w.y === this.seat.y) {
        this.state = 'seated';
        w.facing = this.seat.face;
      } else {
        this.timer = 0.5; // someone was in the way; try again shortly
      }
    } else if (this.state === 'leaving') {
      if (w.x === this.door.x && w.y === this.door.y) {
        this.state = 'exiting';
        w.forceStep(this.outward); // out through the entrance
      } else {
        this.timer = 0.5;
      }
    }
  }

  private leave(mood: 'happy' | 'grumpy') {
    this.state = 'leaving';
    this.mood = mood;
    this.moodTimer = MOOD_TIME;
    this.burger = null;
    this.walker.goTo(this.door.x, this.door.y);
  }

  update(dt: number) {
    this.walker.update(dt);
    this.moodTimer = Math.max(0, this.moodTimer - dt);

    switch (this.state) {
      case 'entering':
      case 'leaving':
        // Retry a walk that got blocked.
        if (this.timer > 0) {
          this.timer -= dt;
          if (this.timer <= 0) {
            const target = this.state === 'entering' ? this.seat : this.door;
            this.walker.goTo(target.x, target.y);
          }
        }
        break;
      case 'seated':
        this.waited += dt;
        if (this.waited >= PATIENCE) {
          this.onGrumpy?.();
          this.leave('grumpy');
        }
        break;
      case 'eating':
        this.timer -= dt;
        if (this.timer <= 0) {
          this.onPay?.(paymentFor(this.waited, this.burger?.burnt ?? false));
          this.leave('happy');
        }
        break;
      case 'exiting':
        if (!this.walker.isMoving) this.state = 'gone';
        break;
    }
  }
}
