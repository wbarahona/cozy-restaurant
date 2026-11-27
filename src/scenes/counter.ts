import type { Scene } from '../engine/scene';
import { VIEW_W } from '../engine/screen';
import { gp, setText, type UI } from '../ui/ui';
import { dishComplete, nextStep, type Counter, type Kitchen } from '../kitchen/model';
import { DISHES, ingredientName, isCooked, type DishId, type IngredientId } from '../kitchen/menu';
import { bestTarget, Dragger, type Box } from '../kitchen/drag';
import { C, drawAlarm, drawArrow, ellipse, pill, rect } from '../kitchen/draw';
import { drawDish, drawDishBig, drawIngredient } from '../kitchen/food';
import { drawBackdrop, drawTray, TRAY_Y } from './closeup';

const PLATE = { x: 90, y: 200 };
const PLATE_BOX: Box = { x: 24, y: 100, w: 132, h: 128 };
const SLOT_Y = 298;

/**
 * Counter close-up: choose a dish, then drag its ingredients onto the plate
 * in order (the arrow shows the next one). Cooked ones come from the stations.
 */
export class CounterScene implements Scene {
  private readonly kitchen: Kitchen;
  private readonly counter: Counter;
  private readonly ui: UI;
  private readonly close: () => void;
  private readonly menu: DishId[];
  private readonly drag = new Dragger();
  private draggingSlot = -1;
  private time = 0;
  private serveBtn!: HTMLButtonElement;
  private dropBtn!: HTMLButtonElement;
  private hint!: HTMLDivElement;
  private title!: HTMLDivElement;
  private badges: HTMLDivElement[] = [];
  private picker: HTMLDivElement | null = null;

  constructor(kitchen: Kitchen, counter: Counter, ui: UI, close: () => void, menu: DishId[]) {
    this.kitchen = kitchen;
    this.counter = counter;
    this.ui = ui;
    this.close = close;
    this.menu = menu;
  }

  get hud() {
    return { label: 'Cerrar', action: this.close };
  }

  private get steps(): IngredientId[] {
    return this.counter.dish ? DISHES[this.counter.dish].steps : [];
  }

  private get slotW() {
    return VIEW_W / Math.max(1, this.steps.length);
  }

  private slotX(i: number) {
    return Math.round(this.slotW * (i + 0.5));
  }

  enter() {
    this.title = this.ui.text('label counter-title', '', VIEW_W / 2, 30);
    this.serveBtn = this.ui.button('Servir', 'btn-serve', () => {
      if (this.kitchen.serve(this.counter)) this.close();
    });
    this.dropBtn = this.ui.button('Botar', 'btn-chip btn-fire btn-drop', () => {
      Object.assign(this.counter, { dish: null, placed: 0, burnt: false });
      this.refresh();
    });
    this.hint = this.ui.text('hint hint-center', '', undefined, 246);
    this.refresh();
  }

  /** Rebuild the dish picker / tray badges after choosing or dropping a dish. */
  private refresh() {
    this.picker?.remove();
    this.picker = null;
    for (const b of this.badges) b.remove();
    this.badges = [];

    if (!this.counter.dish) {
      // Pick what to make.
      const p = this.ui.panel('buy-panel dish-picker');
      this.picker = p;
      const t = document.createElement('div');
      t.className = 'buy-title';
      t.textContent = '¿Qué vas a preparar?';
      p.append(t);
      const list = document.createElement('div');
      list.className = 'dish-list';
      for (const id of this.menu) {
        this.ui.button(DISHES[id].name, 'btn-chip dish-btn', () => {
          this.kitchen.choose(this.counter, id);
          this.refresh();
        }, list);
      }
      p.append(list);
      return;
    }

    // Count badges for cooked ingredients (how many are ready).
    this.steps.forEach((id, i) => {
      if (!isCooked(id)) return;
      const b = this.ui.text('badge', '', this.slotX(i) + 8, SLOT_Y - 12);
      b.dataset.id = id;
      b.style.left = gp(this.slotX(i) + 8);
      this.badges.push(b);
    });
  }

  private canGrab(i: number) {
    const id = this.steps[i];
    if (i < this.counter.placed) return false; // already on the plate
    return !isCooked(id) || this.kitchen.readyCount(id) > 0;
  }

  // ---------- Input ----------

  down(x: number, y: number) {
    if (!this.counter.dish || this.drag.held || dishComplete(this.counter) || y < TRAY_Y) return;
    const i = Math.floor(x / this.slotW);
    if (i < 0 || i >= this.steps.length) return;
    const id = this.steps[i];
    if (!this.canGrab(i)) {
      if (isCooked(id) && i >= this.counter.placed) this.ui.error(`No hay ${ingredientName(id).toLowerCase()} lista`);
      return;
    }
    this.drag.grab((ctx, cx, cy) => drawIngredient(ctx, id, cx, cy), 20, 20, this.slotX(i), SLOT_Y, x, y);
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
      if (this.kitchen.add(this.counter, this.steps[i])) this.drag.release();
      else this.drag.sendBack(this.slotX(i), SLOT_Y, true); // wrong order: wiggle back
    } else {
      this.drag.sendBack(this.slotX(i), SLOT_Y, false);
    }
  }

  // ---------- Loop ----------

  update(dt: number) {
    this.time += dt;
    this.drag.update(dt);
    const dish = this.counter.dish;
    this.serveBtn.hidden = !dishComplete(this.counter);
    this.dropBtn.hidden = !dish || dishComplete(this.counter);
    setText(this.title, dish ? DISHES[dish].name : '');
    const next = nextStep(this.counter);
    setText(this.hint, next ? `Seguí con: ${ingredientName(next)}` : '');
    for (const b of this.badges) setText(b, `×${this.kitchen.readyCount(b.dataset.id as never)}`);
  }

  render(ctx: CanvasRenderingContext2D) {
    drawBackdrop(ctx);
    drawAlarm(ctx, 140, 30, this.kitchen.burning, this.time);

    // Steel countertop with a wooden board and a plate.
    rect(ctx, 0, 92, VIEW_W, TRAY_Y - 92, C.steelLight);
    rect(ctx, 0, 92, VIEW_W, 1, C.outline);
    rect(ctx, 0, 93, VIEW_W, 2, '#e3e8ea');
    pill(ctx, 22, 172, 136, 56, C.woodLight);
    ellipse(ctx, PLATE.x, PLATE.y + 1, 46, 20, C.outline);
    ellipse(ctx, PLATE.x, PLATE.y + 1, 45, 19, C.white);
    ellipse(ctx, PLATE.x, PLATE.y, 34, 13, C.whiteShade);

    const dish = this.counter.dish;
    if (dish) {
      if (dishComplete(this.counter)) {
        drawDishBig(ctx, dish, PLATE.x, PLATE.y - 4, 4, this.counter.burnt);
      } else {
        // What's on the plate so far, laid out around the middle.
        this.steps.slice(0, this.counter.placed).forEach((id, i) => {
          const a = (i / Math.max(1, this.steps.length)) * Math.PI * 2 - Math.PI / 2;
          const r = i === 0 ? 0 : 20;
          drawIngredient(ctx, id, PLATE.x + Math.cos(a) * r * 1.4, PLATE.y + Math.sin(a) * r * 0.6, i === 0 && this.counter.burnt);
        });
      }
      // Little picture of the goal, top left.
      pill(ctx, 6, 98, 26, 20, C.white);
      drawDish(ctx, dish, 19, 108);
    }

    drawTray(ctx);
    this.steps.forEach((id, i) => {
      ctx.globalAlpha = this.canGrab(i) && i !== this.draggingSlot ? 1 : 0.3;
      drawIngredient(ctx, id, this.slotX(i), SLOT_Y);
    });
    ctx.globalAlpha = 1;

    const next = this.counter.placed;
    if (dish && next < this.steps.length && this.draggingSlot < 0) {
      drawArrow(ctx, this.slotX(next), TRAY_Y + 5 + Math.round(Math.abs(Math.sin(this.time * 5)) * 3));
    }
    this.drag.draw(ctx);
  }
}
