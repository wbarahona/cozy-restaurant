import { lps } from '../ui/format';
import type { Scene } from '../engine/scene';
import { VIEW_W, VIEW_H } from '../engine/screen';
import { makeChefFrames } from '../entities/chefSprites';
import { Walker } from '../entities/walker';
import { Collision } from '../world/collision';
import { TapOrDrag } from '../kitchen/drag';
import { Doors } from '../world/doors';
import { TileMap } from '../world/tilemap';
import { buildInterior, ownedSpan, BLOCK_W } from '../world/interior';
import type { Side, Street } from '../street/model';
import type { Clock } from '../game/clock';
import type { DayStats } from '../game/stats';
import { TILE } from '../world/tiles';
import type { Pt } from '../world/pathfind';
import { setText, type UI } from '../ui/ui';
import { itemBurnt, type Counter, type Kitchen, type Station } from '../kitchen/model';
import { C, drawAlarm, rect, Smoke } from '../kitchen/draw';
import { drawDish } from '../kitchen/food';
import { APPLIANCES, DISHES, SIGNATURES, dishStations, knockoffFor, type DishId, type StationKind } from '../kitchen/menu';
import { dishIcon } from '../ui/icons';
import { total, type Payment, type Wallet } from '../kitchen/economy';
import { applyWash, glow, lightAt, windowLightAt } from '../game/lighting';
import { sfx } from '../engine/audio';
import { Customer, IMPATIENT_AT, type Seat } from '../entities/customer';
import { drawHeartBubble, drawMenuBubble, drawOrderBubble, drawStormBubble, drawSweat, drawYumBubble } from '../entities/bubbles';

/** Seconds between customers arriving (random in this range). */
const ARRIVAL_EVERY: [number, number] = [20, 30];
/**
 * Never more than this many unserved orders at once, so it can't get
 * overwhelming. Will grow with upgrades later (e.g. more stoves).
 */
const MAX_PENDING_ORDERS = 2;
/** When the cap (or a full room) holds someone back, how soon to check again. */
const AFTER_SERVED_DELAY = 4;
/** Chance a customer asks for a rival's signature dish (from day 2). */
const SIGNATURE_CHANCE = 0.25;

export interface WorldActions {
  openStation(station: Station): void;
  openCounter(counter: Counter): void;
  openStreet(): void;
  /** Dishes you can make right now. */
  menu(): DishId[];
  /** Appliances installed in this branch's first kitchen. */
  appliances(): StationKind[];
  openUpgrades(): void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** The restaurant: tap to walk, tap stations to use them. */
export class WorldScene implements Scene {
  private map!: TileMap;
  private readonly street: Street;
  readonly side: Side;
  readonly kitchen: Kitchen;
  private readonly purse: Wallet;
  private readonly clock: Clock;
  private readonly stats: DayStats;
  private readonly ui: UI;
  private readonly actions: WorldActions;
  private readonly collision: Collision;
  private doors!: Doors;
  private readonly chef: Walker;
  private readonly smoke = new Smoke();
  private offsetX = 0;
  private offsetY = 0;
  /** Camera left edge in map pixels; follows the chef. */
  private camX = 0;
  private time = 0;
  private readonly press = new TapOrDrag<{ x: number; camX: number }>();
  private dragFrom: { x: number; camX: number } | null = null;
  /** True after the player drags the view; a tap hands the camera back to the chef. */
  private manualCam = false;
  private seats: Seat[] = [];
  /** Middle tile of each entrance mat (one per street-side dining hall). */
  private entrances: Pt[] = [];
  /**
   * Invisible light sources sitting on window edges (map pixels). Only the
   * half on the room side shows: `into` is the direction the light falls.
   */
  private windowLights: (Pt & { into: 'down' | 'up' })[] = [];
  private customers: Customer[] = [];
  private nextArrival = 2;
  /** True while this scene is on screen (it also runs in the background). */
  private visible = false;

  /** One branch of your restaurant: the side of the street it's on, its own kitchen, shared money. */
  constructor(
    street: Street,
    side: Side,
    kitchen: Kitchen,
    purse: Wallet,
    ui: UI,
    actions: WorldActions,
    game: { clock: Clock; stats: DayStats },
  ) {
    this.clock = game.clock;
    this.stats = game.stats;
    this.street = street;
    this.side = side;
    this.kitchen = kitchen;
    this.purse = purse;
    this.ui = ui;
    this.actions = actions;
    this.rebuild();
    this.collision = new Collision(this.map);
    // The chef starts in the dining hall near the branch's first kitchen.
    const startX = this.firstKitchenCol * BLOCK_W + 3;
    this.chef = new Walker(startX, side === 'north' ? 10 : 4, makeChefFrames(), this.collision);
    this.collision.add(this.chef);
    this.chef.onArrive = (faced) => faced && this.interact(faced);
    this.camX = this.cameraGoal();
  }

  private get firstKitchenCol() {
    return this.street.origin[this.side]!;
  }

  /** (Re)build the inside from the lots you own. Called again after buying lots. */
  rebuild() {
    this.map = new TileMap(buildInterior(this.street.lots, this.side, this.firstKitchenCol, this.actions.appliances()));
    // Tile x positions never shift when lots are added, so people and stations stay put.
    this.collision?.setMap(this.map);
    this.doors = new Doors(this.map);
    this.kitchen.sync(this.map);

    // Chairs face their table: '[' sits left of a table, ']' right of it.
    this.seats = [
      ...this.map.positionsOf('[').map(({ x, y }): Seat => ({ x, y, face: 'right', table: { x: x + 1, y } })),
      ...this.map.positionsOf(']').map(({ x, y }): Seat => ({ x, y, face: 'left', table: { x: x - 1, y } })),
    ];
    // Customers use the middle tile of each entrance mat.
    this.entrances = this.map
      .positionsOf('E')
      .filter(({ x, y }) => this.map.charAt(x - 1, y) === 'E' && this.map.charAt(x + 1, y) === 'E');
    this.offsetY = Math.floor((VIEW_H - this.map.image.height) / 2);

    // A light on the bottom edge of each big window, falling into the room.
    this.windowLights = this.map
      .positionsOf('w')
      .map(({ x, y }) => ({ x: (x + 1) * TILE, y: (y + 2) * TILE, into: 'down' as const }));
    // North of the road the shop-front windows are in the near wall (not
    // drawn), so their light comes in along the bottom edge.
    if (this.side === 'north') {
      const bottom = this.map.height * TILE;
      for (const l of this.street.lots.filter((l) => l.owner?.player && l.row === 1)) {
        const x = l.col * BLOCK_W * TILE;
        this.windowLights.push({ x: x + 1.6 * TILE, y: bottom, into: 'up' }, { x: x + 5.4 * TILE, y: bottom, into: 'up' });
      }
    }
  }

  /** Where the camera wants to be: on the chef, kept inside your building. */
  private cameraGoal(): number {
    const chefX = (this.chef.drawX + 0.5) * TILE;
    return this.clampCam(chefX - VIEW_W / 2);
  }

  /** Keep the view inside your building (centred if it fits on screen). */
  private clampCam(x: number): number {
    const span = ownedSpan(this.street.lots, this.side);
    const left = span.from * TILE;
    const width = (span.to - span.from) * TILE;
    if (width <= VIEW_W) return left - (VIEW_W - width) / 2;
    return clamp(x, left, left + width - VIEW_W);
  }

  get hud() {
    return { label: 'Calle', action: () => this.actions.openStreet() };
  }

  enter() {
    this.visible = true;
    this.ui.button('Mejoras', 'btn-staff', () => this.actions.openUpgrades());
  }

  leave() {
    this.visible = false;
  }

  /** Closing time: everyone still inside heads home. */
  closeForTheDay() {
    for (const c of this.customers) this.collision.remove(c.walker);
    this.customers = [];
    this.nextArrival = 2;
  }

  /** A customer's line pops up over their head (only while you're looking). */
  private speak(c: Customer, text: string) {
    if (!this.visible) return;
    const x = c.seated ? c.seat.x : c.walker.drawX;
    const y = c.seated ? c.seat.y : c.walker.drawY;
    this.ui.speech(text, this.offsetX + (x + 0.5) * TILE, this.offsetY + y * TILE - 16);
  }

  /** A customer finished eating and paid. */
  private pay(c: Customer, p: Payment) {
    const amount = total(p);
    sfx('coin');
    this.purse.money += amount;
    const note = p.burnt ? 'quemado · sin propina' : `propina ${lps(p.tip)}`;
    this.stats.served++;
    this.stats.earned += amount;
    this.stats.tips += p.tip;
    if (p.burnt) this.stats.burnt++;
    // Chompr review: 5★ fast, 4★ OK, 3★ slow, 2★ burnt.
    this.stats.review(p.burnt ? 2 : p.tip >= 5 ? 5 : p.tip >= 3 ? 4 : 3);
    if (this.visible) {
      this.ui.floatText([`+${lps(amount)}`, note], this.offsetX + c.seat.x * TILE + 8, this.offsetY + c.seat.y * TILE - 22);
      this.ui.hud.bumpMoney();
    } else {
      this.ui.toast(`Un cliente pagó ${lps(amount)} (${note})`);
    }
  }

  /** The chef walked up to something they tapped. */
  private interact({ x, y }: Pt) {
    const k = this.kitchen;
    switch (this.map.charAt(x, y)) {
      case 'G':
      case 'M':
      case 'R': {
        const station = k.stationAt(x, y);
        if (station) this.actions.openStation(station);
        break;
      }
      case 'C': {
        const counter = k.counterAt(x, y);
        if (!counter) break;
        if (k.holding) this.ui.error('¡Manos llenas! Serví ese plato primero');
        else this.actions.openCounter(counter);
        break;
      }
      case 'T': {
        const plate = k.holding;
        if (!plate) break;
        // Give it to whoever at this table ordered it (longest wait first).
        const diner = this.customers
          .filter((c) => c.waitingForFood && !c.deciding && c.seat.table.x === x && c.seat.table.y === y && c.accepts(plate.dish))
          .sort((a, b) => b.waited - a.waited)[0];
        if (diner) {
          diner.serve(plate);
          k.holding = null;
          sfx('ok');
        } else {
          this.ui.error(`Nadie en esa mesa pidió ${DISHES[plate.dish].name.toLowerCase()}`);
        }
        break;
      }
    }
  }

  // ---------- Input: tap/drag to walk ----------

  private walkToward(px: number, py: number) {
    const tx = clamp(Math.floor((px - this.offsetX) / TILE), 0, this.map.width - 1);
    const ty = clamp(Math.floor((py - this.offsetY) / TILE), 0, this.map.height - 1);
    this.chef.goTo(tx, ty);
  }

  // Tap: walk there. Drag: scroll the view sideways.
  down(x: number, y: number) {
    this.press.press(x, y, { x, camX: this.camX });
  }
  move(x: number, y: number) {
    const started = this.press.dragged(x, y);
    if (started) {
      this.dragFrom = started;
      this.manualCam = true;
    }
    if (this.dragFrom) this.camX = this.clampCam(this.dragFrom.camX - (x - this.dragFrom.x));
  }
  up(x: number, y: number) {
    this.dragFrom = null;
    if (!this.press.tapped()) return;
    this.manualCam = false;
    this.walkToward(x, y);
  }

  // ---------- Loop ----------

  update(dt: number) {
    this.time += dt;
    // Camera glides after the chef.
    if (!this.manualCam) this.camX += (this.cameraGoal() - this.camX) * Math.min(1, dt * 8);
    else this.camX = this.clampCam(this.camX); // e.g. the building just grew
    this.offsetX = Math.round(-this.camX);
    this.chef.update(dt);
    // Stepping into a doorway "bumps" the door open.
    this.doors.update(dt, (x, y) => this.collision.isOccupied(x, y));

    // Steam from cooking stations, thick smoke from burning ones.
    for (const st of this.kitchen.stations.values()) {
      const sx = this.offsetX + st.x * TILE + 8;
      const sy = this.offsetY + st.y * TILE + 2;
      for (const s of st.slots) {
        if (!s.item) continue;
        if (itemBurnt(s.item)) this.smoke.spray(dt, 6, sx, sy, true);
        else this.smoke.spray(dt, 2, sx, sy, false);
      }
    }
    this.smoke.update(dt);
    this.updateCustomers(dt);
  }

  /**
   * What a new customer wants: something from your menu, or (sometimes, from
   * day 2) a rival's signature dish — served as the real thing if you own that
   * rival, otherwise you can only give them the knock-off.
   */
  private pickOrder(): DishId {
    const menu = this.actions.menu();
    const regular = menu.filter((d) => !DISHES[d].knockoffOf);
    // Signature requests only for ones you can answer (the real dish, or its knock-off).
    const askable = SIGNATURES.filter((s) => menu.includes(s) || menu.includes(knockoffFor(s)!));
    if (askable.length && Math.random() < SIGNATURE_CHANCE) {
      return askable[Math.floor(Math.random() * askable.length)];
    }
    return regular[Math.floor(Math.random() * regular.length)];
  }

  /** Morning card: new dish(es) on the menu, and the appliance still missing (if any). */
  announce(dishes: DishId[]) {
    const p = this.ui.panel('buy-panel announce-panel');
    const title = document.createElement('div');
    title.className = 'buy-title';
    title.textContent = dishes.length > 1 ? '¡Nuevos platos!' : '¡Nuevo plato!';
    p.append(title);
    for (const d of dishes) {
      const row = document.createElement('div');
      row.className = 'rival-signature';
      row.append(dishIcon(d), DISHES[d].name);
      p.append(row);
      const missing = dishStations(d).filter((s) => !this.actions.appliances().includes(s));
      if (missing.length) {
        const need = document.createElement('div');
        need.className = 'buy-sub';
        need.textContent = `Necesitás: ${missing.map((s) => APPLIANCES[s].name).join(' y ')} (en Mejoras)`;
        p.append(need);
      }
    }
    const row = document.createElement('div');
    row.className = 'buy-row';
    p.append(row);
    this.ui.button('¡Va pues!', 'btn-buy', () => p.remove(), row);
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
      const taken = new Set(this.customers.map((c) => `${c.seat.x},${c.seat.y}`));
      const free = this.seats.filter((s) => !taken.has(`${s.x},${s.y}`));
      const open = this.entrances.filter((e) => !this.collision.isOccupied(e.x, e.y));
      const door = open[Math.floor(Math.random() * open.length)];
      // No new customers after last call.
      const roomForOrder = this.pendingOrders < MAX_PENDING_ORDERS && !this.clock.lastCall;
      if (roomForOrder && free.length && door) {
        const c = new Customer(free[Math.floor(Math.random() * free.length)], door, this.collision, this.pickOrder(), this.side === 'north' ? 'down' : 'up');
        c.onPay = (p) => this.pay(c, p);
        c.onSay = (text) => this.speak(c, text);
        c.onGrumpy = () => {
          this.stats.grumpy++;
          this.stats.review(1); // left without food: 1★
        };
        this.collision.add(c.walker);
        this.customers.push(c);
        const [min, max] = ARRIVAL_EVERY;
        this.nextArrival = min + Math.random() * (max - min);
      } else {
        this.nextArrival = AFTER_SERVED_DELAY;
      }
    }

    for (const c of this.customers) c.update(dt);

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

    for (const st of this.kitchen.stations.values()) this.drawStationStatus(ctx, st);
    // A plate in progress shows on its counter.
    for (const c of this.kitchen.counters.values()) {
      if (c.dish && c.placed) drawDish(ctx, c.dish, ox + c.x * TILE + 8, oy + c.y * TILE + 5, c.burnt);
    }
    // Food being eaten sits on the diner's table (with a bite flicker).
    for (const c of this.customers) {
      if (c.state === 'eating' && c.plate && Math.floor(this.time * 3) % 3) {
        drawDish(ctx, c.plate.dish, ox + c.seat.table.x * TILE + 8, oy + c.seat.table.y * TILE + 6, c.plate.burnt);
      }
    }

    // Fire alarm on the kitchen wall, by the first stove.
    const first = [...this.kitchen.stations.values()].find((s) => s.kind === 'estufa');
    // On the wall beside the stove's extractor hood (works for both sides of the street).
    if (first) drawAlarm(ctx, ox + (first.x + 1) * TILE + 3, oy + (first.y - 1) * TILE + 4, this.kitchen.burning, this.time);

    if (this.chef.tapped) this.drawTargetMarker(ctx, this.chef.tapped);

    // People drawn back to front so nearer ones overlap farther ones.
    const people: { y: number; draw: () => void }[] = [
      { y: this.chef.drawY, draw: () => this.drawChef(ctx) },
      ...this.customers.map((c) => ({ y: c.seated ? c.seat.y : c.walker.drawY, draw: () => this.drawCustomer(ctx, c) })),
    ];
    people.sort((a, b) => a.y - b.y).forEach((p) => p.draw());

    this.smoke.draw(ctx);
    // Indoors the lights are always on: time of day only tints gently, the
    // room sits a little in the shade, and the windows let the outside light in.
    const span = ownedSpan(this.street.lots, this.side);
    const area = [this.offsetX + span.from * TILE, this.offsetY, (span.to - span.from) * TILE, this.map.image.height] as const;
    applyWash(ctx, lightAt(this.clock.minutes, 0.35), ...area);
    applyWash(ctx, { wash: 'rgb(228,221,210)', lamps: 0 }, ...area);
    const sun = windowLightAt(this.clock.minutes);
    // Each window light shows only its room-side half, inside the building.
    for (const l of this.windowLights) {
      const lx = this.offsetX + l.x;
      const ly = this.offsetY + l.y;
      ctx.save();
      ctx.beginPath();
      ctx.rect(...area);
      ctx.clip();
      ctx.beginPath();
      ctx.rect(lx - 30, l.into === 'down' ? ly : ly - 30, 60, 30);
      ctx.clip();
      glow(ctx, lx, ly, 26, sun.power * 1.6, sun.color);
      ctx.restore();
    }
  }


  private drawChef(ctx: CanvasRenderingContext2D) {
    const cx = Math.round(this.offsetX + this.chef.drawX * TILE);
    const cy = Math.round(this.offsetY + this.chef.drawY * TILE);
    ctx.drawImage(this.chef.sprite, cx, cy);
    if (this.kitchen.holding) {
      const bob = Math.round(Math.sin(this.time * 6));
      drawDish(ctx, this.kitchen.holding.dish, cx + 8, cy - 3 + bob, this.kitchen.holding.burnt);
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
      else drawStormBubble(ctx, headX, y);
    } else if (c.deciding) {
      drawMenuBubble(ctx, headX, y);
    } else if (c.waitingForFood) {
      const impatient = c.waited >= IMPATIENT_AT;
      drawOrderBubble(ctx, headX, y, impatient, this.time, c.order);
      if (impatient && Math.floor(this.time * 2) % 2 === 0) drawSweat(ctx, x + 12, y + 1);
    } else if (c.state === 'eating') {
      drawYumBubble(ctx, headX, y);
    }
  }

  /** Little pans / food dots on a station's tile while it's cooking. */
  private drawStationStatus(ctx: CanvasRenderingContext2D, st: Station) {
    const px = this.offsetX + st.x * TILE;
    const py = this.offsetY + st.y * TILE;
    st.slots.forEach((s, i) => {
      if (!s.pan && !s.item) return;
      const x = px + 2 + i * 4;
      const y = py + 2;
      if (st.kind === 'estufa' && Math.sin(this.time * 20 + i * 2) > -0.3) rect(ctx, x, y + 4, 4, 1, C.flameA);
      if (st.kind === 'estufa') rect(ctx, x, y, 4, 4, C.panRim);
      if (s.item) rect(ctx, x + 1, y + 1, 2, 2, itemBurnt(s.item) ? '#2b1d17' : '#e0b070');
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
