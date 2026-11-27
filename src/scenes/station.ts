import type { Scene } from '../engine/scene';
import { VIEW_W } from '../engine/screen';
import { setText, type UI } from '../ui/ui';
import { sfx } from '../engine/audio';
import { canPull, itemBurnt, itemDone, wantsFlip, type Kitchen, type Slot, type Station } from '../kitchen/model';
import { COOKABLES, stationSupplies, type CookId, type DishId } from '../kitchen/menu';
import { boxAt, bestTarget, Dragger, inBox, TapOrDrag, type Box } from '../kitchen/drag';
import { BURNER_R, C, disc, drawAlarm, drawBurner, drawCheck, drawPan, PAN_R, pill, rect, Smoke } from '../kitchen/draw';
import { drawCooking, drawIngredient, drawRaw } from '../kitchen/food';
import { drawBackdrop, drawTray, TRAY_Y } from './closeup';

const SLOT_POS = [
  { x: 32, y: 104 },
  { x: 90, y: 104 },
  { x: 148, y: 104 },
];
const READY: Box = { x: 98, y: 182, w: 76, h: 62 };
const SUPPLY_Y = 291;

type Grab = { kind: 'pan' } | { kind: 'raw'; id: CookId } | { kind: 'slot'; i: number };

const HINT = {
  estufa: 'Poné un sartén y luego la comida. Tocala para darle vuelta.',
  comal: 'Poné la tortilla en el comal. Tocala para darle vuelta.',
  freidora: 'Meté la comida en la canasta. Sacala cuando esté doradita.',
} as const;

const slotBox = (i: number) => boxAt(SLOT_POS[i].x, SLOT_POS[i].y, BURNER_R * 2, BURNER_R * 2);

/**
 * A cooking station close-up: drag raw food into a slot (the stove needs a
 * pan first), tap to flip (not in the fryer), drag it to the board when done.
 */
export class StationScene implements Scene {
  private readonly kitchen: Kitchen;
  private readonly station: Station;
  private readonly ui: UI;
  private readonly close: () => void;
  private readonly supplies: CookId[];
  private readonly drag = new Dragger();
  private readonly press = new TapOrDrag<Grab>();
  private readonly smoke = new Smoke();
  private dragging: Grab | null = null;
  private lifted = -1; // slot whose food is in the player's hand
  private readonly wiggle = [0, 0, 0];
  private readonly toss = [0, 0, 0];
  private time = 0;
  private badges: { id: CookId; el: HTMLDivElement }[] = [];

  constructor(kitchen: Kitchen, station: Station, ui: UI, close: () => void, menu: DishId[]) {
    this.kitchen = kitchen;
    this.station = station;
    this.ui = ui;
    this.close = close;
    this.supplies = stationSupplies(station.kind, menu);
  }

  get hud() {
    return { label: 'Cerrar', action: this.close };
  }

  private get needsPan() {
    return this.station.kind === 'estufa';
  }

  /** Supply tray items: [x position, what]. The stove's pan stack comes first. */
  private get trayItems(): { x: number; grab: Grab }[] {
    const grabs: Grab[] = [...(this.needsPan ? [{ kind: 'pan' } as Grab] : []), ...this.supplies.map((id): Grab => ({ kind: 'raw', id }))];
    const step = VIEW_W / grabs.length;
    return grabs.map((grab, i) => ({ x: Math.round(step * (i + 0.5)), grab }));
  }

  /** Spots on the "ready" board, one per thing this station makes. */
  private boardSpot(i: number) {
    return { x: READY.x + 14 + (i % 2) * 36, y: READY.y + 24 + Math.floor(i / 2) * 18 };
  }

  enter() {
    this.ui.text('label', 'Listo', READY.x + READY.w / 2, READY.y + 4);
    this.ui.text('hint', HINT[this.station.kind], 8, 188).style.width = 'calc(var(--px) * 84)';
    this.badges = this.supplies.map((id, i) => {
      const p = this.boardSpot(i);
      return { id, el: this.ui.text('label board-count', '', p.x + 16, p.y - 4) };
    });
  }

  // ---------- Input ----------

  down(x: number, y: number) {
    if (this.drag.held) return;
    for (const t of this.trayItems) {
      if (y > TRAY_Y && Math.abs(x - t.x) < 16) return this.press.press(x, y, t.grab);
    }
    SLOT_POS.forEach((p, i) => {
      const s = this.station.slots[i];
      if ((s.item || s.pan) && i !== this.lifted && Math.hypot(x - p.x, y - p.y) <= PAN_R + 2) {
        this.press.press(x, y, { kind: 'slot', i });
      }
    });
  }

  move(x: number, y: number) {
    if (this.drag.held) return this.drag.move(x, y);
    const grab = this.press.dragged(x, y);
    if (!grab) return;
    const home = this.trayItems.find((t) => JSON.stringify(t.grab) === JSON.stringify(grab));

    if (grab.kind === 'pan') {
      this.drag.grab(drawPan, PAN_R * 2, PAN_R * 2, home!.x, SUPPLY_Y, x, y);
    } else if (grab.kind === 'raw') {
      this.drag.grab((ctx, cx, cy) => drawRaw(ctx, grab.id, cx, cy), 24, 24, home!.x, SUPPLY_Y, x, y);
    } else {
      const s = this.station.slots[grab.i];
      if (!canPull(s)) {
        this.wiggle[grab.i] = 0.35;
        if (s.item) this.ui.error(COOKABLES[s.item.id].sides === 2 ? 'Cocinalo de los dos lados primero' : 'Todavía no está listo');
        else if (this.needsPan) this.ui.error('Ponele algo al sartén');
        return;
      }
      const item = s.item!;
      const pan = this.needsPan;
      this.lifted = grab.i;
      const { x: sx, y: sy } = SLOT_POS[grab.i];
      this.drag.grab(
        (ctx, cx, cy) => {
          if (pan) drawPan(ctx, cx, cy);
          drawCooking(ctx, item, cx, cy);
        },
        PAN_R * 2,
        PAN_R * 2,
        sx,
        sy,
        x,
        y,
      );
    }
    this.dragging = grab;
    this.drag.move(x, y);
  }

  up() {
    const tap = this.press.tapped();
    if (tap?.kind === 'slot') {
      const s = this.station.slots[tap.i];
      if (!s.item) return;
      if (COOKABLES[s.item.id].sides === 1) return this.ui.error('En la freidora no se le da vuelta');
      this.kitchen.flip(s);
      sfx('flip');
      this.toss[tap.i] = 0.25;
      return;
    }

    const box = this.drag.box;
    const grab = this.dragging;
    this.dragging = null;
    if (!box || !grab) return;
    const slots = this.station.slots;
    const home = this.trayItems.find((t) => JSON.stringify(t.grab) === JSON.stringify(grab));

    if (grab.kind === 'pan') {
      const i = bestTarget(box, slots.map((s, i) => (!s.pan ? slotBox(i) : null)));
      if (i >= 0) {
        slots[i].pan = true;
        this.drag.release();
      } else this.drag.sendBack(home!.x, SUPPLY_Y, false);
    } else if (grab.kind === 'raw') {
      const ready = (s: Slot, i: number) => !s.item && i !== this.lifted && (!this.needsPan || s.pan);
      const i = bestTarget(box, slots.map((s, i) => (ready(s, i) ? slotBox(i) : null)));
      if (i >= 0) {
        slots[i].item = { id: grab.id, down: 0, cook: [0, 0] };
        this.drag.release();
      } else {
        const bare = this.needsPan ? bestTarget(box, slots.map((s, i) => (!s.pan ? slotBox(i) : null))) : -1;
        if (bare >= 0) this.ui.toast('Primero poné un sartén al fuego');
        this.drag.sendBack(home!.x, SUPPLY_Y, bare >= 0);
      }
    } else {
      const i = grab.i;
      if (bestTarget(box, [READY]) === 0) {
        this.kitchen.pull(slots[i]);
        this.lifted = -1;
        this.drag.release();
      } else {
        this.drag.sendBack(SLOT_POS[i].x, SLOT_POS[i].y, false, () => (this.lifted = -1));
      }
    }
  }

  // ---------- Loop ----------

  update(dt: number) {
    this.time += dt;
    this.drag.update(dt);
    for (let i = 0; i < 3; i++) {
      this.wiggle[i] = Math.max(0, this.wiggle[i] - dt);
      this.toss[i] = Math.max(0, this.toss[i] - dt);
      const item = this.station.slots[i].item;
      if (!item || i === this.lifted) continue;
      const { x, y } = SLOT_POS[i];
      if (itemBurnt(item)) this.smoke.spray(dt, 14, x, y - 6, true, 2);
      else this.smoke.spray(dt, 4, x, y - 6, false, 2);
    }
    this.smoke.update(dt);
    for (const b of this.badges) setText(b.el, `×${this.kitchen.readyCount(b.id)}`);
  }

  render(ctx: CanvasRenderingContext2D) {
    drawBackdrop(ctx);
    drawAlarm(ctx, 140, 30, this.kitchen.burning, this.time);
    const kind = this.station.kind;

    // The appliance.
    pill(ctx, 2, 58, 176, 112, C.steel);
    if (kind === 'freidora') {
      // One long vat of hot oil.
      pill(ctx, 5, 61, 170, 88, C.grate);
      rect(ctx, 8, 66, 164, 78, '#d9a440');
      for (let i = 0; i < 14; i++) {
        const bx = 12 + ((i * 37) % 156);
        const by = 70 + ((i * 23 + Math.floor(this.time * 20)) % 70);
        if (this.station.slots.some((s) => s.item)) rect(ctx, bx, by, 2, 2, '#f3d27a');
      }
    } else {
      pill(ctx, 5, 61, 170, 88, C.grate);
    }
    this.station.slots.forEach((s, i) => {
      const { x } = SLOT_POS[i];
      rect(ctx, x - 4, 154, 8, 9, C.outline);
      rect(ctx, x - 3, 155, 6, 7, s.item || s.pan ? C.alarmRed : C.grateDark);
    });
    this.station.slots.forEach((s, i) => this.drawSlot(ctx, s, i));

    // Ready board: what's been cooked here, waiting for the counter.
    pill(ctx, READY.x, READY.y, READY.w, READY.h, C.woodLight);
    rect(ctx, READY.x + 3, READY.y + 14, READY.w - 6, 1, C.woodDark);
    this.supplies.forEach((id, i) => {
      const p = this.boardSpot(i);
      ctx.globalAlpha = this.kitchen.readyCount(id) ? 1 : 0.35;
      drawIngredient(ctx, id, p.x, p.y);
      ctx.globalAlpha = 1;
    });

    drawTray(ctx);
    for (const t of this.trayItems) {
      if (t.grab.kind === 'pan') {
        drawPan(ctx, t.x - 3, SUPPLY_Y - 3);
        drawPan(ctx, t.x, SUPPLY_Y);
      } else if (t.grab.kind === 'raw') {
        drawRaw(ctx, t.grab.id, t.x, SUPPLY_Y);
      }
    }

    this.smoke.draw(ctx);
    this.drag.draw(ctx);
  }

  private drawSlot(ctx: CanvasRenderingContext2D, s: Slot, i: number) {
    const { x, y } = SLOT_POS[i];
    const kind = this.station.kind;
    const here = i !== this.lifted;
    const shake = this.wiggle[i] > 0 ? Math.round(Math.sin(this.wiggle[i] * 55) * 3) : 0;

    if (kind === 'estufa') {
      drawBurner(ctx, x, y, s.pan && here, this.time);
      if (!s.pan || !here) return;
      drawPan(ctx, x + shake, y);
    } else if (kind === 'comal') {
      // A round iron comal per spot, glowing a bit when something's on it.
      disc(ctx, x, y, BURNER_R, C.outline);
      disc(ctx, x, y, BURNER_R - 1, '#2f3337');
      disc(ctx, x, y, BURNER_R - 4, s.item ? '#3d3a36' : '#3a3f44');
    } else {
      // Fryer basket: a wire mesh with a handle.
      rect(ctx, x - 19, y - 16, 38, 32, C.outline);
      for (let gx = x - 18; gx < x + 19; gx += 4) rect(ctx, gx, y - 15, 1, 30, '#8d969b');
      for (let gy = y - 15; gy < y + 16; gy += 4) rect(ctx, x - 18, gy, 36, 1, '#8d969b');
      rect(ctx, x + 19, y - 2, 8, 4, C.woodDark);
    }

    const item = s.item;
    if (!item || !here) return;
    let lift = 0;
    if (this.toss[i] > 0) lift = Math.round(Math.sin((1 - this.toss[i] / 0.25) * Math.PI) * 8);
    else if (wantsFlip(item)) lift = Math.round(Math.abs(Math.sin(this.time * 7)) * 3);
    drawCooking(ctx, item, x + shake, y - lift);
    if (itemDone(item) && !itemBurnt(item)) drawCheck(ctx, x + 13, y - 15);
  }
}
