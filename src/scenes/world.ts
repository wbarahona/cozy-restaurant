import type { Scene } from '../engine/scene';
import { VIEW_W, VIEW_H } from '../engine/screen';
import { makeChefFrames } from '../entities/chefSprites';
import { Walker } from '../entities/walker';
import { Collision } from '../world/collision';
import { Doors } from '../world/doors';
import type { TileMap } from '../world/tilemap';
import { TILE } from '../world/tiles';
import type { Pt } from '../world/pathfind';
import { setText, type UI } from '../ui/ui';
import { pattyBurnt, type Counter, type Kitchen, type Stove } from '../kitchen/model';
import { C, cookColor, drawAlarm, drawCoin, drawMiniBurger, rect, Smoke } from '../kitchen/draw';
import { total, type Payment } from '../kitchen/economy';
import { Customer, IMPATIENT_AT, type Seat } from '../entities/customer';
import { drawGrumpyBubble, drawHeartBubble, drawOrderBubble } from '../entities/bubbles';

/** Seconds between customers arriving (random in this range). */
const ARRIVAL_EVERY: [number, number] = [20, 30];
/**
 * Never more than this many unserved orders at once, so it can't get
 * overwhelming. Will grow with upgrades later (e.g. more stoves).
 */
const MAX_PENDING_ORDERS = 2;
/** When the cap (or a full room) holds someone back, how soon to check again. */
const AFTER_SERVED_DELAY = 4;
const BURGER: ['bottomBun', 'patty', 'cheese', 'lettuce', 'topBun'] = ['bottomBun', 'patty', 'cheese', 'lettuce', 'topBun'];

export interface WorldActions {
  openStove(stove: Stove): void;
  openCounter(counter: Counter): void;
  openStreet(): void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** The restaurant: tap to walk, tap stations to use them. */
export class WorldScene implements Scene {
  private readonly map: TileMap;
  private readonly kitchen: Kitchen;
  private readonly ui: UI;
  private readonly actions: WorldActions;
  private readonly collision: Collision;
  private readonly doors: Doors;
  private readonly chef: Walker;
  private readonly smoke = new Smoke();
  private readonly offsetX: number;
  private readonly offsetY: number;
  private time = 0;
  private pressed = false;
  private readonly seats: Seat[];
  private readonly door: Pt;
  private customers: Customer[] = [];
  private nextArrival = 2;
  /** True while this scene is on screen (it also runs in the background). */
  private visible = false;
  private wallet: HTMLDivElement | null = null;

  constructor(map: TileMap, kitchen: Kitchen, ui: UI, actions: WorldActions) {
    this.map = map;
    this.kitchen = kitchen;
    this.ui = ui;
    this.actions = actions;
    this.collision = new Collision(map);
    this.doors = new Doors(map);
    this.chef = new Walker(3, 10, makeChefFrames(), this.collision);
    this.collision.add(this.chef);
    this.chef.onArrive = (faced) => faced && this.interact(faced);

    // Chairs face their table: '[' sits left of a table, ']' right of it.
    this.seats = [
      ...map.positionsOf('[').map(({ x, y }): Seat => ({ x, y, face: 'right', table: { x: x + 1, y } })),
      ...map.positionsOf(']').map(({ x, y }): Seat => ({ x, y, face: 'left', table: { x: x - 1, y } })),
    ];
    // Customers come and go through the middle of the entrance mat.
    const mat = map.positionsOf('E');
    this.door = mat[Math.floor(mat.length / 2)];

    // No camera yet: just center the restaurant on screen.
    this.offsetX = Math.floor((VIEW_W - map.image.width) / 2);
    this.offsetY = Math.floor((VIEW_H - map.image.height) / 2);
  }

  enter() {
    this.visible = true;
    this.ui.button('Street', 'btn-street', () => this.actions.openStreet());
    this.wallet = this.ui.text('wallet', `$${this.kitchen.money}`);
  }

  leave() {
    this.visible = false;
    this.wallet = null;
  }

  /** A customer finished eating and paid. */
  private pay(c: Customer, p: Payment) {
    const amount = total(p);
    this.kitchen.money += amount;
    const note = p.burnt ? 'burnt · no tip' : `tip $${p.tip}`;
    if (this.visible && this.wallet) {
      this.ui.floatText([`+$${amount}`, note], this.offsetX + c.seat.x * TILE + 8, this.offsetY + c.seat.y * TILE - 22);
      setText(this.wallet, `$${this.kitchen.money}`);
      this.ui.bump(this.wallet);
    } else {
      this.ui.toast(`A customer paid $${amount} (${note})`);
    }
  }

  /** The chef walked up to something they tapped. */
  private interact({ x, y }: Pt) {
    const k = this.kitchen;
    switch (this.map.charAt(x, y)) {
      case 'G': {
        const stove = k.stoveAt(x, y);
        if (stove) this.actions.openStove(stove);
        break;
      }
      case 'C': {
        const counter = k.counterAt(x, y);
        if (!counter) break;
        if (k.holding) this.ui.toast('Hands full! Serve that burger first');
        else this.actions.openCounter(counter);
        break;
      }
      case 'T':
        if (!k.holding) break;
        if (k.tableBurger(x, y)) {
          this.ui.toast('This table already has a burger');
        } else {
          k.setTableBurger(x, y, k.holding);
          k.holding = null;
        }
        break;
    }
  }

  // ---------- Input: tap/drag to walk ----------

  private walkToward(px: number, py: number) {
    const tx = clamp(Math.floor((px - this.offsetX) / TILE), 0, this.map.width - 1);
    const ty = clamp(Math.floor((py - this.offsetY) / TILE), 0, this.map.height - 1);
    this.chef.goTo(tx, ty);
  }

  down(x: number, y: number) {
    this.pressed = true;
    this.walkToward(x, y);
  }
  move(x: number, y: number) {
    if (this.pressed) this.walkToward(x, y);
  }
  up() {
    this.pressed = false;
  }

  // ---------- Loop ----------

  update(dt: number) {
    this.time += dt;
    this.chef.update(dt);
    // Stepping into a doorway "bumps" the door open.
    this.doors.update(dt, (x, y) => this.collision.isOccupied(x, y));

    // Steam from cooking stoves, thick smoke from burning ones.
    for (const stove of this.kitchen.stoves.values()) {
      const sx = this.offsetX + stove.x * TILE + 8;
      const sy = this.offsetY + stove.y * TILE + 2;
      for (const b of stove.burners) {
        if (!b.patty) continue;
        if (pattyBurnt(b.patty)) this.smoke.spray(dt, 6, sx, sy, true);
        else this.smoke.spray(dt, 2, sx, sy, false);
      }
    }
    this.smoke.update(dt);
    this.updateCustomers(dt);
  }

  /** Orders not served yet: customers walking in or seated waiting for food. */
  private get pendingOrders() {
    return this.customers.filter((c) => c.state === 'entering' || c.waitingForFood).length;
  }

  private updateCustomers(dt: number) {
    // New arrivals: only while there's room under the order cap, a free seat,
    // and nobody standing in the entrance. Otherwise check again shortly.
    this.nextArrival -= dt;
    if (this.nextArrival <= 0) {
      const taken = new Set(this.customers.map((c) => c.seat));
      const free = this.seats.filter((s) => !taken.has(s));
      const roomForOrder = this.pendingOrders < MAX_PENDING_ORDERS;
      if (roomForOrder && free.length && !this.collision.isOccupied(this.door.x, this.door.y)) {
        const c = new Customer(free[Math.floor(Math.random() * free.length)], this.door, this.collision);
        c.onPay = (p) => this.pay(c, p);
        this.collision.add(c.walker);
        this.customers.push(c);
        const [min, max] = ARRIVAL_EVERY;
        this.nextArrival = min + Math.random() * (max - min);
      } else {
        this.nextArrival = AFTER_SERVED_DELAY;
      }
    }

    for (const c of this.customers) c.update(dt);

    // A burger on a table goes to whoever there has waited longest.
    for (const [k] of this.kitchen.tables) {
      const [x, y] = k.split(',').map(Number);
      const diner = this.customers
        .filter((c) => c.waitingForFood && c.seat.table.x === x && c.seat.table.y === y)
        .sort((a, b) => b.waited - a.waited)[0];
      if (diner) diner.serve(this.kitchen.takeTableBurger(x, y)!);
    }

    for (const c of this.customers) if (c.state === 'gone') this.collision.remove(c.walker);
    this.customers = this.customers.filter((c) => c.state !== 'gone');
  }

  render(ctx: CanvasRenderingContext2D) {
    const ox = this.offsetX;
    const oy = this.offsetY;
    ctx.fillStyle = '#1b1b1f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.drawImage(this.map.image, ox, oy);
    this.doors.draw(ctx, ox, oy);

    for (const stove of this.kitchen.stoves.values()) this.drawStoveStatus(ctx, stove);
    for (const c of this.kitchen.counters.values()) {
      if (c.stack.length) drawMiniBurger(ctx, c.stack, ox + c.x * TILE + 8, oy + c.y * TILE + 7, 8, c.burnt);
    }
    for (const [k, burger] of this.kitchen.tables) {
      const [x, y] = k.split(',').map(Number);
      drawMiniBurger(ctx, BURGER, ox + x * TILE + 8, oy + y * TILE + 8, 8, burger.burnt);
    }
    // Burgers being eaten sit on the diner's table.
    for (const c of this.customers) {
      if (c.state === 'eating' && c.burger) {
        const bite = Math.floor(this.time * 3) % 2; // chomp chomp
        drawMiniBurger(ctx, BURGER, ox + c.seat.table.x * TILE + 8, oy + c.seat.table.y * TILE + 8, 8 - bite * 2, c.burger.burnt);
      }
    }

    // Fire alarm on the kitchen wall, above the first stove.
    const first = this.kitchen.stoves.values().next().value;
    if (first) drawAlarm(ctx, ox + first.x * TILE + 3, oy + 4, this.kitchen.burning, this.time);

    if (this.chef.tapped) this.drawTargetMarker(ctx, this.chef.tapped);

    // People drawn back to front so nearer ones overlap farther ones.
    const people: { y: number; draw: () => void }[] = [
      { y: this.chef.drawY, draw: () => this.drawChef(ctx) },
      ...this.customers.map((c) => ({ y: c.seated ? c.seat.y : c.walker.drawY, draw: () => this.drawCustomer(ctx, c) })),
    ];
    people.sort((a, b) => a.y - b.y).forEach((p) => p.draw());

    this.smoke.draw(ctx);
    drawCoin(ctx, 10, 10); // wallet icon (amount is HTML text beside it)
  }

  private drawChef(ctx: CanvasRenderingContext2D) {
    const cx = Math.round(this.offsetX + this.chef.drawX * TILE);
    const cy = Math.round(this.offsetY + this.chef.drawY * TILE);
    ctx.drawImage(this.chef.sprite, cx, cy);
    if (this.kitchen.holding) {
      const bob = Math.round(Math.sin(this.time * 6));
      drawMiniBurger(ctx, BURGER, cx + 8, cy + bob, 10, this.kitchen.holding.burnt);
    }
  }

  private drawCustomer(ctx: CanvasRenderingContext2D, c: Customer) {
    let x: number;
    let y: number;
    if (c.seated) {
      // Sitting: lifted a little so they sit on the chair's cushion.
      x = this.offsetX + c.seat.x * TILE;
      y = this.offsetY + c.seat.y * TILE - 4;
      const chew = c.state === 'eating' ? Math.floor(this.time * 6) % 2 : 0;
      ctx.drawImage(c.sprites.sit[c.seat.face === 'right' ? 'right' : 'left'], x, y + chew);
    } else {
      x = Math.round(this.offsetX + c.walker.drawX * TILE);
      y = Math.round(this.offsetY + c.walker.drawY * TILE);
      ctx.drawImage(c.walker.sprite, x, y);
    }

    const headX = x + 8;
    if (c.moodTimer > 0) {
      if (c.mood === 'happy') drawHeartBubble(ctx, headX, y);
      else drawGrumpyBubble(ctx, headX, y);
    } else if (c.waitingForFood) {
      drawOrderBubble(ctx, headX, y, c.waited >= IMPATIENT_AT, this.time);
    }
  }

  /** Mini pans with flames on the stove tile while cooking. */
  private drawStoveStatus(ctx: CanvasRenderingContext2D, stove: Stove) {
    const px = this.offsetX + stove.x * TILE;
    const py = this.offsetY + stove.y * TILE;
    stove.burners.forEach((b, i) => {
      if (!b.pan) return;
      const x = px + 2 + i * 4;
      const y = py + 3;
      if (Math.sin(this.time * 20 + i * 2) > -0.3) rect(ctx, x, y + 4, 4, 1, C.flameA);
      rect(ctx, x, y, 4, 4, C.panRim);
      rect(ctx, x + 1, y + 1, 2, 2, b.patty ? cookColor(b.patty.cook[b.patty.down === 0 ? 1 : 0]) : C.pan);
    });
  }

  private drawTargetMarker(ctx: CanvasRenderingContext2D, { x, y }: Pt) {
    // Four little blinking corners around the destination tile.
    if (Math.floor(this.time * 4) % 2) return;
    const px = this.offsetX + x * TILE;
    const py = this.offsetY + y * TILE;
    ctx.fillStyle = '#fff8e7';
    for (const [cx, cy] of [
      [0, 0],
      [TILE - 2, 0],
      [0, TILE - 2],
      [TILE - 2, TILE - 2],
    ]) {
      ctx.fillRect(px + cx, py + cy, 2, 2);
    }
  }
}
