import type { PointerHandler } from './input';
import type { HudButton } from '../ui/hud';

/** One screen of the game: the restaurant, the stove close-up, the counter... */
export interface Scene extends PointerHandler {
  /** Build this scene's HTML (buttons, labels). The UI layer is cleared before. */
  enter?(): void;
  /** Called when switching away from this scene. */
  leave?(): void;
  /** The top bar's view-switching button while this scene is open. */
  readonly hud?: HudButton;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
}
