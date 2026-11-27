import type { Scene } from '../engine/scene';
import type { UI } from '../ui/ui';
import { setText } from '../ui/ui';
import { canPullPan, pattyBurnt, pattyDone, wantsFlip, type Burner, type Kitchen, type Stove } from '../kitchen/model';
import { boxAt, bestTarget, Dragger, inBox, TapOrDrag, type Box } from '../kitchen/drag';
import { BURNER_R, C, drawAlarm, drawBurner, drawCheck, drawLayer, drawPan, drawPattyTop, PAN_R, pill, rect, Smoke } from '../kitchen/draw';
import { drawBackdrop, drawTray, TRAY_Y } from './closeup';

const BURNERS = [
  { x: 32, y: 104 },
  { x: 90, y: 104 },
  { x: 148, y: 104 },
];
const READY: Box = { x: 98, y: 182, w: 76, h: 62 };
const PAN_SUPPLY = { x: 50, y: 291 };
const PATTY_SUPPLY = { x: 132, y: 291 };

type Grab = { kind: 'pan' } | { kind: 'patty' } | { kind: 'burner'; i: number };

const burnerBox = (i: number) => boxAt(BURNERS[i].x, BURNERS[i].y, BURNER_R * 2, BURNER_R * 2);
const drawRawPatty = (ctx: CanvasRenderingContext2D, x: number, y: number) => drawPattyTop(ctx, x, y);

/**
 * Stove close-up: drag pans onto burners, raw patties into pans, tap to flip,
 * drag finished pans to the Ready board.
 */
export class StoveScene implements Scene {
  private readonly kitchen: Kitchen;
  private readonly stove: Stove;
  private readonly ui: UI;
  private readonly close: () => void;
  private readonly drag = new Dragger();
  private readonly press = new TapOrDrag<Grab>();
  private readonly smoke = new Smoke();
  private dragging: Grab | null = null;
  private lifted = -1; // burner whose pan is in the player's hand
  private readonly wiggle = [0, 0, 0];
  private readonly toss = [0, 0, 0];
  private time = 0;
  private readyLabel!: HTMLDivElement;

  constructor(kitchen: Kitchen, stove: Stove, ui: UI, close: () => void) {
    this.kitchen = kitchen;
    this.stove = stove;
    this.ui = ui;
    this.close = close;
  }

  enter() {
    this.ui.text('title', 'Stove');
    this.ui.button('×', 'btn-close', this.close);
    this.readyLabel = this.ui.text('label', '', READY.x + READY.w / 2, READY.y + 4);
    this.ui.text('hint', 'Tap a patty to flip it. Pull the pan when both sides are cooked.', 8, 192).style.width = 'calc(var(--px) * 84)';
  }

  // ---------- Input ----------

  down(x: number, y: number) {
    if (this.drag.held) return;
    if (inBox(x, y, boxAt(PAN_SUPPLY.x, PAN_SUPPLY.y, 52, 48))) return this.press.press(x, y, { kind: 'pan' });
    if (inBox(x, y, boxAt(PATTY_SUPPLY.x, PATTY_SUPPLY.y, 40, 40))) return this.press.press(x, y, { kind: 'patty' });
    BURNERS.forEach((b, i) => {
      if (this.stove.burners[i].pan && i !== this.lifted && Math.hypot(x - b.x, y - b.y) <= PAN_R + 2) {
        this.press.press(x, y, { kind: 'burner', i });
      }
    });
  }

  move(x: number, y: number) {
    if (this.drag.held) return this.drag.move(x, y);
    const grab = this.press.dragged(x, y);
    if (!grab) return;

    if (grab.kind === 'pan') {
      this.drag.grab(drawPan, PAN_R * 2, PAN_R * 2, PAN_SUPPLY.x, PAN_SUPPLY.y, x, y);
    } else if (grab.kind === 'patty') {
      this.drag.grab(drawRawPatty, 24, 24, PATTY_SUPPLY.x, PATTY_SUPPLY.y, x, y);
    } else {
      const b = this.stove.burners[grab.i];
      if (!canPullPan(b)) {
        this.wiggle[grab.i] = 0.35;
        this.ui.toast(b.patty ? 'Cook both sides first' : 'Add a patty to the pan');
        return;
      }
      const p = b.patty!;
      this.lifted = grab.i;
      const { x: bx, y: by } = BURNERS[grab.i];
      this.drag.grab(
        (ctx, cx, cy) => {
          drawPan(ctx, cx, cy);
          drawPattyTop(ctx, cx, cy, p);
        },
        PAN_R * 2,
        PAN_R * 2,
        bx,
        by,
        x,
        y,
      );
    }
    this.dragging = grab;
    this.drag.move(x, y);
  }

  up() {
    const tap = this.press.tapped();
    if (tap?.kind === 'burner') {
      const b = this.stove.burners[tap.i];
      if (b.patty) {
        this.kitchen.flip(b);
        this.toss[tap.i] = 0.25;
      }
      return;
    }

    const box = this.drag.box;
    const grab = this.dragging;
    this.dragging = null;
    if (!box || !grab) return;
    const burners = this.stove.burners;

    if (grab.kind === 'pan') {
      const i = bestTarget(box, burners.map((b, i) => (!b.pan ? burnerBox(i) : null)));
      if (i >= 0) {
        burners[i].pan = true;
        this.drag.release();
      } else {
        this.drag.sendBack(PAN_SUPPLY.x, PAN_SUPPLY.y, false);
      }
    } else if (grab.kind === 'patty') {
      const i = bestTarget(box, burners.map((b, i) => (b.pan && !b.patty && i !== this.lifted ? burnerBox(i) : null)));
      if (i >= 0) {
        burners[i].patty = { down: 0, cook: [0, 0] };
        this.drag.release();
      } else {
        // Dropped on a bare burner? That's a mistake worth explaining.
        const bare = bestTarget(box, burners.map((b, i) => (!b.pan ? burnerBox(i) : null)));
        if (bare >= 0) this.ui.toast('Put a pan on the fire first');
        this.drag.sendBack(PATTY_SUPPLY.x, PATTY_SUPPLY.y, bare >= 0);
      }
    } else {
      const i = grab.i;
      if (bestTarget(box, [READY]) === 0) {
        this.kitchen.pullPan(burners[i]);
        this.lifted = -1;
        this.drag.release();
      } else {
        this.drag.sendBack(BURNERS[i].x, BURNERS[i].y, false, () => (this.lifted = -1));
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
      const p = this.stove.burners[i].patty;
      if (!p || i === this.lifted) continue;
      const { x, y } = BURNERS[i];
      if (pattyBurnt(p)) this.smoke.spray(dt, 14, x, y - 6, true, 2);
      else this.smoke.spray(dt, 4, x, y - 6, false, 2);
    }
    this.smoke.update(dt);
    setText(this.readyLabel, `Ready: ${this.kitchen.readyPatties.length}`);
  }

  render(ctx: CanvasRenderingContext2D) {
    drawBackdrop(ctx);
    drawAlarm(ctx, 140, 30, this.kitchen.burning, this.time);

    // Stove body with knobs.
    pill(ctx, 2, 58, 176, 112, C.steel);
    pill(ctx, 5, 61, 170, 88, C.grate);
    this.stove.burners.forEach((b, i) => {
      const { x } = BURNERS[i];
      rect(ctx, x - 4, 154, 8, 9, C.outline);
      rect(ctx, x - 3, 155, 6, 7, b.pan ? C.alarmRed : C.grateDark);
    });

    this.stove.burners.forEach((b, i) => this.drawBurnerSlot(ctx, b, i));

    // Ready board with the cooked patties lined up.
    pill(ctx, READY.x, READY.y, READY.w, READY.h, C.woodLight);
    rect(ctx, READY.x + 3, READY.y + 14, READY.w - 6, 1, C.woodDark);
    this.kitchen.readyPatties.slice(0, 6).forEach((p, i) => {
      drawLayer(ctx, 'patty', READY.x + 15 + (i % 3) * 23, READY.y + 32 + Math.floor(i / 3) * 14, 18, { burnt: p.burnt, thick: 2 });
    });

    drawTray(ctx);
    // Endless supplies: a stack of pans and a pile of raw patties.
    drawPan(ctx, PAN_SUPPLY.x - 3, PAN_SUPPLY.y - 3);
    drawPan(ctx, PAN_SUPPLY.x, PAN_SUPPLY.y);
    drawRawPatty(ctx, PATTY_SUPPLY.x - 4, PATTY_SUPPLY.y - 4);
    drawRawPatty(ctx, PATTY_SUPPLY.x + 4, PATTY_SUPPLY.y - 2);
    drawRawPatty(ctx, PATTY_SUPPLY.x, PATTY_SUPPLY.y + 3);

    this.smoke.draw(ctx);
    this.drag.draw(ctx);
  }

  private drawBurnerSlot(ctx: CanvasRenderingContext2D, b: Burner, i: number) {
    const { x, y } = BURNERS[i];
    const onFire = b.pan && i !== this.lifted;
    drawBurner(ctx, x, y, onFire, this.time);
    if (!onFire) return;

    const shake = this.wiggle[i] > 0 ? Math.round(Math.sin(this.wiggle[i] * 55) * 3) : 0;
    drawPan(ctx, x + shake, y);
    const p = b.patty;
    if (!p) return;

    let lift = 0;
    if (this.toss[i] > 0) lift = Math.round(Math.sin((1 - this.toss[i] / 0.25) * Math.PI) * 8); // flip toss
    else if (wantsFlip(p)) lift = Math.round(Math.abs(Math.sin(this.time * 7)) * 3); // "flip me!"
    drawPattyTop(ctx, x + shake, y - lift, p);
    if (pattyDone(p) && !pattyBurnt(p)) drawCheck(ctx, x + 13, y - 15);
  }
}
