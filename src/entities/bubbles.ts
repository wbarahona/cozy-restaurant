// Little pixel speech bubbles above customers' heads.
import { C, pill, rect } from '../kitchen/draw';
import { drawDish } from '../kitchen/food';
import type { DishId } from '../kitchen/menu';

type Ctx = CanvasRenderingContext2D;

const HEART = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];

function bubble(ctx: Ctx, cx: number, bottom: number, fill: string) {
  const x = Math.round(cx) - 9;
  const y = Math.round(bottom) - 13;
  pill(ctx, x, y, 18, 11, fill);
  // Tail pointing down at the head.
  rect(ctx, x + 8, y + 10, 3, 1, fill);
  rect(ctx, x + 8, y + 11, 2, 1, C.outline);
  rect(ctx, x + 7, y + 10, 1, 1, C.outline);
  rect(ctx, x + 11, y + 10, 1, 1, C.outline);
  return { x: x + 2, y };
}

/** What they ordered — flashes pink when the customer is running out of patience. */
export function drawOrderBubble(ctx: Ctx, cx: number, bottom: number, impatient: boolean, time: number, dish: DishId) {
  const flash = impatient && Math.floor(time * 3) % 2 === 0;
  const { x, y } = bubble(ctx, cx, bottom, flash ? '#ffc9c2' : C.white);
  drawDish(ctx, dish, x + 7, y + 5);
}

export function drawHeartBubble(ctx: Ctx, cx: number, bottom: number) {
  const { x, y } = bubble(ctx, cx, bottom, C.white);
  HEART.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) if (row[dx] === 'x') rect(ctx, x + 4 + dx, y + 2 + dy, 1, 1, '#e8465a');
  });
}

/** Reading the menu: a little menu card. */
export function drawMenuBubble(ctx: Ctx, cx: number, bottom: number) {
  const { x, y } = bubble(ctx, cx, bottom, C.white);
  rect(ctx, x + 4, y + 2, 6, 7, C.outline);
  rect(ctx, x + 5, y + 3, 4, 5, '#f3e3c3');
  rect(ctx, x + 5, y + 4, 3, 1, C.woodDark);
  rect(ctx, x + 5, y + 6, 4, 1, C.woodDark);
}

/** Eating: a happy face with its tongue out. */
export function drawYumBubble(ctx: Ctx, cx: number, bottom: number) {
  const { x, y } = bubble(ctx, cx, bottom, C.white);
  rect(ctx, x + 4, y + 3, 1, 2, C.outline);
  rect(ctx, x + 9, y + 3, 1, 2, C.outline);
  rect(ctx, x + 4, y + 6, 6, 1, C.outline);
  rect(ctx, x + 6, y + 7, 2, 1, '#e8465a');
}

/** Leaving angry: a dark storm cloud with a lightning bolt. */
export function drawStormBubble(ctx: Ctx, cx: number, bottom: number) {
  const { x, y } = bubble(ctx, cx, bottom, '#5d6166');
  rect(ctx, x + 3, y + 2, 8, 3, '#3a3f44');
  rect(ctx, x + 7, y + 5, 2, 1, '#ffd75e');
  rect(ctx, x + 6, y + 6, 2, 1, '#ffd75e');
  rect(ctx, x + 6, y + 7, 1, 1, '#ffd75e');
}

/** A sweat drop by the head (running out of patience). */
export function drawSweat(ctx: Ctx, x: number, y: number) {
  rect(ctx, x + 1, y, 1, 1, C.outline);
  rect(ctx, x, y + 1, 3, 3, C.outline);
  rect(ctx, x + 1, y + 1, 1, 2, '#9fd3e6');
}

/** Grumpy "..." */
export function drawGrumpyBubble(ctx: Ctx, cx: number, bottom: number) {
  const { x, y } = bubble(ctx, cx, bottom, '#b8c4c9');
  for (let i = 0; i < 3; i++) rect(ctx, x + 3 + i * 3, y + 5, 2, 2, C.outline);
}
