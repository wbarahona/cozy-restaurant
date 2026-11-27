// Shared look for the kitchen close-ups: tiled wall, header bar, bottom tray.
import { VIEW_W, VIEW_H } from '../engine/screen';
import { C, rect } from '../kitchen/draw';

/** Same height as the top bar (HUD), which sits on top of it. */
export const HEADER_H = 20;
export const TRAY_Y = 262;

export function drawBackdrop(ctx: CanvasRenderingContext2D) {
  rect(ctx, 0, 0, VIEW_W, VIEW_H, C.wall);
  // Subway tiles.
  for (let y = HEADER_H; y < TRAY_Y; y += 8) {
    rect(ctx, 0, y, VIEW_W, 1, C.grout);
    const shift = ((y - HEADER_H) / 8) % 2 ? 8 : 0;
    for (let x = shift; x < VIEW_W; x += 16) rect(ctx, x, y, 1, 8, C.grout);
  }
  rect(ctx, 0, 0, VIEW_W, HEADER_H, C.woodDark);
  rect(ctx, 0, HEADER_H, VIEW_W, 1, C.outline);
}

export function drawTray(ctx: CanvasRenderingContext2D) {
  rect(ctx, 0, TRAY_Y, VIEW_W, VIEW_H - TRAY_Y, C.wood);
  rect(ctx, 0, TRAY_Y, VIEW_W, 1, C.outline);
  rect(ctx, 0, TRAY_Y + 1, VIEW_W, 2, C.woodLight);
  for (let x = 30; x < VIEW_W; x += 60) rect(ctx, x, TRAY_Y + 3, 1, VIEW_H - TRAY_Y, C.woodDark);
}
