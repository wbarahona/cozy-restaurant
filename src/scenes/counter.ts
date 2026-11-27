import type { Scene } from '../engine/scene';
import { VIEW_W } from '../engine/screen';
import type { UI } from '../ui/ui';
import { gp, setText } from '../ui/ui';
import { burgerComplete, LAYERS, nextLayer, type Counter, type Kitchen, type Layer } from '../kitchen/model';
import { bestTarget, Dragger, type Box } from '../kitchen/drag';
import { C, drawAlarm, drawArrow, drawIcon, drawLayer, ellipse, pill, rect } from '../kitchen/draw';
import { drawBackdrop, drawTray, TRAY_Y } from './closeup';

const PLATE = { x: 90, y: 214 };
const PLATE_BOX: Box = { x: 24, y: 100, w: 132, h: 128 };
const SLOT_W = VIEW_W / LAYERS.length;
const SLOT_Y = 298;
const slotX = (i: number) => Math.round(SLOT_W * (i + 0.5));

/** Counter close-up: drag ingredients from the tray onto the plate, in order. */
export class CounterScene implements Scene {
  private readonly kitchen: Kitchen;
  private readonly counter: Counter;
  private readonly ui: UI;
  private readonly close: () => void;
  private readonly drag = new Dragger();
  private draggingSlot = -1;
  private time = 0;
  private serveBtn!: HTMLButtonElement;
  private hint!: HTMLDivElement;
  private badge!: HTMLDivElement;

  constructor(kitchen: Kitchen, counter: Counter, ui: UI, close: () => void) {
    this.kitchen = kitchen;
    this.counter = counter;
    this.ui = ui;
    this.close = close;
  }

  enter() {
    this.ui.text('title', 'Counter');
    this.ui.button('×', 'btn-close', this.close);
    this.serveBtn = this.ui.button('Serve', 'btn-serve', () => {
      if (this.kitchen.serve(this.counter)) this.close();
    });
    this.hint = this.ui.text('hint hint-center', '', undefined, 246);
    const pattySlot = LAYERS.indexOf('patty');
    this.badge = this.ui.text('badge', '', slotX(pattySlot) + 10, SLOT_Y - 12);
    this.badge.style.left = gp(slotX(pattySlot) + 10);
  }

  private get pattiesReady() {
    return this.kitchen.readyPatties.length;
  }

  private canGrab(i: number) {
    if (i < this.counter.stack.length) return false; // already on the plate
    return LAYERS[i] !== 'patty' || this.pattiesReady > 0;
  }

  // ---------- Input ----------

  down(x: number, y: number) {
    if (this.drag.held || burgerComplete(this.counter) || y < TRAY_Y) return;
    const i = Math.floor(x / SLOT_W);
    if (i < 0 || i >= LAYERS.length) return;
    if (!this.canGrab(i)) {
      if (LAYERS[i] === 'patty' && i >= this.counter.stack.length) this.ui.toast('No cooked patties yet');
      return;
    }
    const layer: Layer = LAYERS[i];
    this.drag.grab((ctx, cx, cy) => drawIcon(ctx, layer, cx, cy), 24, 24, slotX(i), SLOT_Y, x, y);
    this.draggingSlot = i;
  }

  move(x: number, y: number) {
    this.drag.move(x, y);
  }

  up() {
    const box = this.drag.box;
    const i = this.draggingSlot;
    this.draggingSlot = -1;
    if (!box || i < 0) return;

    if (bestTarget(box, [PLATE_BOX]) === 0) {
      if (this.kitchen.addLayer(this.counter, LAYERS[i])) this.drag.release();
      else this.drag.sendBack(slotX(i), SLOT_Y, true); // wrong order: wiggle back
    } else {
      this.drag.sendBack(slotX(i), SLOT_Y, false);
    }
  }

  // ---------- Loop ----------

  update(dt: number) {
    this.time += dt;
    this.drag.update(dt);
    const done = burgerComplete(this.counter);
    this.serveBtn.hidden = !done;
    setText(this.hint, nextLayer(this.counter) === 'patty' && this.pattiesReady === 0 ? 'Cook patties at the stove first' : '');
    setText(this.badge, `×${this.pattiesReady}`);
  }

  render(ctx: CanvasRenderingContext2D) {
    drawBackdrop(ctx);
    drawAlarm(ctx, 140, 30, this.kitchen.burning, this.time);

    // Steel countertop with a wooden board and a plate.
    rect(ctx, 0, 92, VIEW_W, TRAY_Y - 92, C.steelLight);
    rect(ctx, 0, 92, VIEW_W, 1, C.outline);
    rect(ctx, 0, 93, VIEW_W, 2, '#e3e8ea');
    pill(ctx, 22, 186, 136, 44, C.woodLight);
    ellipse(ctx, PLATE.x, PLATE.y + 1, 46, 10, C.outline);
    ellipse(ctx, PLATE.x, PLATE.y + 1, 45, 9, C.white);
    ellipse(ctx, PLATE.x, PLATE.y, 34, 6, C.whiteShade);

    // The burger so far, bottom to top.
    let bottom = PLATE.y + 2;
    for (const layer of this.counter.stack) {
      bottom -= drawLayer(ctx, layer, PLATE.x, bottom, 60, { burnt: layer === 'patty' && this.counter.burnt });
    }

    drawTray(ctx);
    LAYERS.forEach((layer, i) => {
      const dragging = i === this.draggingSlot;
      ctx.globalAlpha = this.canGrab(i) && !dragging ? 1 : 0.3;
      drawIcon(ctx, layer, slotX(i), SLOT_Y);
    });
    ctx.globalAlpha = 1;

    const next = this.counter.stack.length;
    if (next < LAYERS.length && this.draggingSlot < 0) {
      drawArrow(ctx, slotX(next), TRAY_Y + 5 + Math.round(Math.abs(Math.sin(this.time * 5)) * 3));
    }

    this.drag.draw(ctx);
  }
}
