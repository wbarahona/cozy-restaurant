import type { Pt, Route } from '../world/pathfind';

export type Dir = 'down' | 'up' | 'left' | 'right';

/** frames[dir] = [standing, step A, step B] */
export type WalkFrames = Record<Dir, HTMLCanvasElement[]>;

/** Seconds to walk one tile. */
const STEP_TIME = 0.22;

/** What the walker needs from the world to move around. */
export interface Navigator {
  route(self: Walker, tap: Pt): Route | null;
  canEnter(x: number, y: number, self: Walker): boolean;
}

const DELTA: Record<Dir, [number, number]> = {
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0],
};

export function dirTo(from: Pt, to: Pt): Dir {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/**
 * Grid-locked walker. Always stands on a whole tile; a step slides from
 * the previous tile to the next over STEP_TIME. While stepping, x/y already
 * hold the destination tile, so nobody else can step into it.
 */
export class Walker {
  x: number;
  y: number;
  facing: Dir = 'down';
  /** The tile the player tapped (shown with a marker until we arrive). */
  tapped: Pt | null = null;
  /** Called when a walk ends; `faced` is the tapped object we turned to, if any. */
  onArrive: ((faced: Pt | null) => void) | null = null;

  private route: Pt[] = [];
  private faceOnArrival: Pt | null = null;
  private fromX: number;
  private fromY: number;
  private moving = false;
  private t = 0; // 0..1 progress of the current step
  private foot = 0; // alternates left/right foot each step
  private readonly frames: WalkFrames;
  private readonly nav: Navigator;

  constructor(x: number, y: number, frames: WalkFrames, nav: Navigator) {
    this.x = this.fromX = x;
    this.y = this.fromY = y;
    this.frames = frames;
    this.nav = nav;
  }

  goTo(x: number, y: number) {
    this.tapped = { x, y };
    this.plan();
  }

  private plan() {
    if (!this.tapped) return;
    const r = this.nav.route(this, this.tapped);
    this.route = r?.path ?? [];
    this.faceOnArrival = r?.face ?? null;
  }

  update(dt: number) {
    if (this.moving) {
      this.t += dt / STEP_TIME;
      if (this.t < 1) return;
      // Arrived. Chain straight into the next step so walking doesn't stutter.
      const leftover = this.t - 1;
      this.moving = false;
      if (this.startStep()) this.t = leftover;
      return;
    }
    this.startStep();
  }

  private startStep(): boolean {
    if (!this.tapped) return false;

    if (this.route.length === 0) {
      // Arrived: turn toward the tapped object (table, stove...) if there is one.
      const faced = this.faceOnArrival;
      if (faced) this.facing = dirTo(this, faced);
      this.tapped = null;
      this.faceOnArrival = null;
      this.onArrive?.(faced);
      return false;
    }

    let next = this.route[0];
    if (!this.nav.canEnter(next.x, next.y, this)) {
      // Someone stepped in the way: try another way, otherwise wait a frame.
      this.plan();
      if (this.route.length === 0) return false;
      next = this.route[0];
      if (!this.nav.canEnter(next.x, next.y, this)) return false;
    }

    this.route.shift();
    this.facing = dirTo(this, next);
    this.fromX = this.x;
    this.fromY = this.y;
    this.x = next.x;
    this.y = next.y;
    this.moving = true;
    this.t = 0;
    this.foot ^= 1;
    return true;
  }

  /** Appear mid-step, walking in from (fromX, fromY), e.g. from off the map. */
  enterFrom(fromX: number, fromY: number) {
    this.fromX = fromX;
    this.fromY = fromY;
    this.facing = dirTo({ x: fromX, y: fromY }, this);
    this.moving = true;
    this.t = 0;
  }

  /** Take one step ignoring collision (e.g. walking out the entrance, off the map). */
  forceStep(dir: Dir) {
    const [sx, sy] = DELTA[dir];
    this.route = [];
    this.tapped = null;
    this.facing = dir;
    this.fromX = this.x;
    this.fromY = this.y;
    this.x += sx;
    this.y += sy;
    this.moving = true;
    this.t = 0;
    this.foot ^= 1;
  }

  get isMoving() {
    return this.moving;
  }

  /** Position in tiles, interpolated mid-step. */
  get drawX() {
    return this.moving ? this.fromX + (this.x - this.fromX) * this.t : this.x;
  }
  get drawY() {
    return this.moving ? this.fromY + (this.y - this.fromY) * this.t : this.y;
  }

  get sprite(): HTMLCanvasElement {
    // Step pose for the first half of the step, standing for the second half.
    const frame = this.moving && this.t < 0.5 ? 1 + this.foot : 0;
    return this.frames[this.facing][frame];
  }
}
