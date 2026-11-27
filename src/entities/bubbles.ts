// Little pixel speech bubbles above customers' heads.
import { C, drawMiniBurger, pill, rect } from '../kitchen/draw';

type Ctx = CanvasRenderingContext2D;

const HEART = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];

function bubble(ctx: Ctx, cx: number, bottom: number, fill: string) {
  const x = Math.round(cx) - 7;
  const y = Math.round(bottom) - 12;
  pill(ctx, x, y, 14, 10, fill);
  // Tail pointing down at the head.
  rect(ctx, x + 6, y + 9, 3, 1, fill);
  rect(ctx, x + 6, y + 10, 2, 1, C.outline);
  rect(ctx, x + 5, y + 9, 1, 1, C.outline);
  rect(ctx, x + 9, y + 9, 1, 1, C.outline);
  return { x, y };
}

/** "I'd like a burger" — flashes pink when the customer is running out of patience. */
export function drawOrderBubble(ctx: Ctx, cx: number, bottom: number, impatient: boolean, time: number) {
  const flash = impatient && Math.floor(time * 3) % 2 === 0;
  const { x, y } = bubble(ctx, cx, bottom, flash ? '#ffc9c2' : C.white);
  drawMiniBurger(ctx, ['bottomBun', 'patty', 'cheese', 'lettuce', 'topBun'], x + 7, y + 8, 8);
}

export function drawHeartBubble(ctx: Ctx, cx: number, bottom: number) {
  const { x, y } = bubble(ctx, cx, bottom, C.white);
  HEART.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) if (row[dx] === 'x') rect(ctx, x + 4 + dx, y + 2 + dy, 1, 1, '#e8465a');
  });
}

/** Grumpy "..." */
export function drawGrumpyBubble(ctx: Ctx, cx: number, bottom: number) {
  const { x, y } = bubble(ctx, cx, bottom, '#b8c4c9');
  for (let i = 0; i < 3; i++) rect(ctx, x + 3 + i * 3, y + 5, 2, 2, C.outline);
}
