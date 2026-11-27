import type { PointerHandler } from './input';

/** One screen of the game: the restaurant, the stove close-up, the counter... */
export interface Scene extends PointerHandler {
  /** Build this scene's HTML (buttons, labels). The UI layer is cleared before. */
  enter?(): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
}
