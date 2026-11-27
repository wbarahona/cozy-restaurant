import { lps } from '../ui/format';
import type { Scene } from '../engine/scene';
import { VIEW_W, VIEW_H } from '../engine/screen';
import { gp, setText, type UI } from '../ui/ui';
import { itemBurnt, type Kitchen } from '../kitchen/model';
import type { Wallet } from '../kitchen/economy';
import { C, drawArrow, rect, Smoke } from '../kitchen/draw';
import { TapOrDrag } from '../kitchen/drag';
import { COLUMNS, STREET_NAME, type BlockKind, type Lot } from '../street/layout';
import { sideOf, type Offer, type Side, type Street } from '../street/model';
import { chimneyAt, drawBuilding, drawEmptyLot, drawGround, drawRoad, LOT, type Joins } from '../street/draw';
import { StreetLife, drawDrains, drawLamps, drawLampGlow, type RoadGeo } from '../street/life';
import { applyWash, glow, lightAt, windowLightAt } from '../game/lighting';
import type { Clock } from '../game/clock';
import type { Game } from '../sim/game';
import { rating } from '../sim/business';
import { chefIcon, chomprLogo, dishIcon, ratingStars, starIcons } from '../ui/icons';
import { DISHES, SIGNATURES } from '../kitchen/menu';
import { resetGame } from '../game/save';
import { musicPlaying, setMusic, setSfx, sfx, sound } from '../engine/audio';
import { facesStreetDown } from '../street/layout';

const MARGIN_X = 12;
const WORLD_W = MARGIN_X * 2 + COLUMNS * LOT;
const MAX_SCROLL = WORLD_W - VIEW_W;
const TOP = 36; // y of the first row of lots
const ROAD_H = 44;
/** y of each lot row: two rows north of the road, two south. */
const ROW_Y = [TOP, TOP + LOT, TOP + LOT * 2 + ROAD_H, TOP + LOT * 3 + ROAD_H];
const ROAD_Y = TOP + LOT * 2;
/** Road measurements, shared with the street life (cars, pedestrians). */
export const STREET_GEO: RoadGeo = { roadY: ROAD_Y, roadH: ROAD_H, width: WORLD_W };

const KIND_NAME: Record<BlockKind, string> = { kitchen: 'Cocina', messhall: 'Comedor' };

/** Bird's-eye view of the street. Drag to scroll, tap lots to buy, tap your place to go in. */
export class StreetScene implements Scene {
  private readonly purse: Wallet;
  /** Each branch's kitchen, if that branch exists (for chimney smoke). */
  private readonly kitchenOf: (side: Side) => Kitchen | undefined;
  /** Go into your branch on that side of the street. */
  private readonly enterBranch: (side: Side) => void;
  private readonly street: Street;
  private readonly ui: UI;
  private readonly close: () => void;
  /** Rebuild the restaurant interior after a purchase. */
  private readonly onPurchase: () => void;
  private readonly smoke = new Smoke();
  private readonly clock: Clock;
  private readonly geo = STREET_GEO;
  /** Cars and pedestrians. Kept between visits so the street doesn't reset. */
  private readonly life: StreetLife;
  private readonly game: Game;
  private readonly openStaff: () => void;
  /** Save and go back to the title screen. */
  private readonly toMainMenu: () => void;
  private readonly press = new TapOrDrag<{ x: number; scroll: number }>();
  private dragFrom: { x: number; scroll: number } | null = null;
  private scroll: number;
  private time = 0;
  private labels: { el: HTMLDivElement; worldX: number }[] = [];
  private placedFor = NaN;
  private offer: Offer | null = null;
  private panel: HTMLDivElement | null = null;

  constructor(
    purse: Wallet,
    street: Street,
    ui: UI,
    close: () => void,
    onPurchase: () => void,
    kitchenOf: (side: Side) => Kitchen | undefined,
    enterBranch: (side: Side) => void,
    clock: Clock,
    life: StreetLife,
    game: Game,
    openStaff: () => void,
    toMainMenu: () => void,
  ) {
    this.toMainMenu = toMainMenu;
    this.game = game;
    this.openStaff = openStaff;
    this.clock = clock;
    this.life = life;
    this.purse = purse;
    this.kitchenOf = kitchenOf;
    this.enterBranch = enterBranch;
    this.street = street;
    this.ui = ui;
    this.close = close;
    this.onPurchase = onPurchase;
    // Start centered on the player's restaurant.
    const mine = street.lots.find((l) => l.owner?.player)!;
    this.scroll = this.clampScroll(MARGIN_X + mine.col * LOT + LOT / 2 - VIEW_W / 2);
  }

  get hud() {
    return { label: 'Adentro', action: this.close };
  }

  enter() {
    this.ui.text('hint hint-center', 'Tocá un lote para comprar · tu local para entrar', undefined, 279);
    this.ui.button('Personal', 'btn-staff', () => this.openStaff());
    this.ui.button('Mis números', 'btn-mystats', () => this.openMyStats());
    this.buildLabels();
    this.updateDoors();
  }

  /** Pedestrians head for the doors of street-facing dining halls. */
  private updateDoors() {
    const doorsOn = (row: number) =>
      this.street.lots.filter((l) => l.row === row && l.kind === 'messhall').map((l) => this.lotX(l) + LOT / 2);
    this.life.doors = { north: doorsOn(1), south: doorsOn(2) };
  }

  // ---------- Labels ----------

  /** One name sign per restaurant (per side of the street), over its dining halls. */
  private buildLabels() {
    for (const { el } of this.labels) el.remove();
    this.labels = [];
    this.placedFor = NaN;

    const groups = new Map<string, Lot[]>();
    for (const l of this.street.lots) {
      if (!l.owner || l.kind !== 'messhall') continue;
      const key = `${l.owner.id}:${l.row < 2 ? 'n' : 's'}`;
      groups.set(key, [...(groups.get(key) ?? []), l]);
    }
    for (const all of groups.values()) {
      // Sign goes over the street-row dining halls (the shop fronts).
      const front = all.filter((l) => l.row === 1 || l.row === 2);
      const halls = front.length ? front : all;
      const owner = halls[0].owner!;
      const centre = halls.reduce((sum, l) => sum + this.lotX(l) + LOT / 2, 0) / halls.length;
      const top = Math.min(...halls.map((l) => ROW_Y[l.row]));
      const north = halls[0].row < 2;
      const el = this.ui.text('lot-label', owner.player ? this.game.restaurantName : owner.name);
      el.style.top = gp(top + (north ? 14 : 22));
      this.labels.push({ el, worldX: centre });
    }
    this.labels.push({
      // In the upper lane, clear of the dashed centre line.
      el: this.ui.text('street-label', STREET_NAME.toUpperCase(), undefined, ROAD_Y + 8),
      worldX: WORLD_W / 2,
    });
  }

  // ---------- Buying ----------

  private openOffer(lot: Lot) {
    const result = this.street.offer(lot);
    if ('error' in result) {
      this.closeOffer();
      this.ui.error(result.error);
      return;
    }
    this.offer = result;
    this.refreshPanel();
  }

  // ---------- Your stats ----------

  private openMyStats() {
    this.closeOffer();
    const p = this.ui.panel('buy-panel mystats-panel');
    this.panel = p;
    const today = this.game.stats;
    const all = this.game.lifetime;
    const title = (t: string) => {
      const d = document.createElement('div');
      d.className = 'mystats-title';
      d.textContent = t;
      p.append(d);
    };
    const rows = (list: [string, string][]) => {
      const box = document.createElement('div');
      box.className = 'rival-stats';
      for (const [k, v] of list) {
        const row = document.createElement('div');
        row.className = 'summary-row';
        row.innerHTML = '<span></span><b></b>';
        row.children[0].textContent = k;
        row.children[1].textContent = v;
        box.append(row);
      }
      p.append(box);
    };
    title(`Hoy · día ${this.clock.day}`);
    rows([
      ['Clientes', `${today.served}`],
      ['Ganado', `${lps(today.earned)}`],
      ['Propinas', `${lps(today.tips)}`],
      ['Calificación chompr', today.reviews ? today.rating.toFixed(1) + ' ★' : '–'],
      ['Quemados · enojados', `${today.burnt} · ${today.grumpy}`],
      ['Sueldos de hoy', `${lps(this.game.wages)}`],
    ]);
    title(`En total · ${all.days} día${all.days === 1 ? '' : 's'} cerrado${all.days === 1 ? '' : 's'}`);
    rows([
      ['Clientes', `${all.served + today.served}`],
      ['Ganado', `${lps(all.earned + today.earned)}`],
      ['Sueldos pagados', `${lps(all.wages)}`],
      ['Mejor día (ganancia)', `${lps(all.bestDay)}`],
      ['Calificación chompr', all.reviews + today.reviews ? ((all.reviewStars + today.reviewStars) / (all.reviews + today.reviews)).toFixed(1) + ' ★' : '–'],
      ['Cocineros · lotes', `${this.game.chefs.length} · ${this.street.lots.filter((l) => l.owner?.player).length}`],
    ]);
    const actions = document.createElement('div');
    actions.className = 'buy-row';
    p.append(actions);
    // Name your glorieta.
    const nameRow = document.createElement('div');
    nameRow.className = 'buy-row';
    const nameInput = document.createElement('input');
    nameInput.className = 'offer-input name-input';
    nameInput.maxLength = 22;
    nameInput.value = this.game.restaurantName;
    nameInput.placeholder = 'Nombre de tu glorieta';
    nameInput.addEventListener('pointerdown', (e) => e.stopPropagation());
    nameRow.append(nameInput);
    this.ui.button('Guardar', 'btn-buy', () => {
      const name = nameInput.value.trim();
      if (!name) return;
      this.game.restaurantName = name;
      this.buildLabels();
      this.ui.toast(`¡Bienvenidos a ${name}!`);
    }, nameRow);
    p.insertBefore(nameRow, actions);
    this.ui.button('Cerrar', 'btn-cancel', () => this.closeOffer(), actions);
    // Sound settings.
    const music = this.ui.button('', 'btn-chip', () => {
      setMusic(!musicPlaying());
      setTimeout(soundLabels, 100);
    }, actions);
    const fx = this.ui.button('', 'btn-chip', () => {
      setSfx(!sound.sfx);
      soundLabels();
    }, actions);
    const soundLabels = () => {
      music.textContent = `Música: ${musicPlaying() ? 'sí' : 'no'}`;
      fx.textContent = `Efectos: ${sound.sfx ? 'sí' : 'no'}`;
    };
    soundLabels();
    this.ui.button('Menú principal', 'btn-chip', () => this.toMainMenu(), actions);
    // Reset needs a second tap, so it can't happen by accident.
    const reset = this.ui.button('Empezar de cero', 'btn-chip btn-fire', () => {
      if (reset.dataset.armed) return resetGame();
      reset.dataset.armed = '1';
      reset.textContent = 'Tocá otra vez para borrar todo';
    }, actions);
  }

  // ---------- Rivals: stats and buyouts ----------

  /** A rival's numbers next to yours, and (if your building touches theirs) an offer box. */
  private openRival(id: string, message = '') {
    this.closeOffer();
    const r = this.game.rival(id);
    const owner = this.street.lots.find((l) => l.owner?.id === id)?.owner;
    if (!r || !owner) return;
    const p = this.ui.panel('buy-panel rival-panel');
    this.panel = p;
    const add = (cls: string, text: string) => {
      const d = document.createElement('div');
      d.className = cls;
      d.textContent = text;
      p.append(d);
      return d;
    };
    add('buy-title', owner.name);
    // Chompr: the street's (totally original) restaurant review app.
    const score = rating(r.chefs);
    const review = add('chompr', '');
    const brand = chomprLogo();
    const num = document.createElement('span');
    num.textContent = score.toFixed(1);
    review.append(brand, ratingStars(score), num);
    // Their kitchen crew: a chef icon with pixel stars under each one.
    const crew = add('rival-crew', '');
    for (const tier of r.chefs) {
      const c = document.createElement('div');
      c.className = 'rival-chef';
      c.append(chefIcon(), starIcons(tier));
      crew.append(c);
    }
    // Their signature dish: the reason to buy them out.
    const sig = SIGNATURES.find((d) => DISHES[d].signatureOf === id);
    if (sig) {
      const row = add('rival-signature', '');
      const text = document.createElement('span');
      text.innerHTML = '<b>Plato estrella:</b> ';
      text.append(DISHES[sig].name);
      row.append(dishIcon(sig), text);
      add('buy-sub', 'Si comprás este negocio, lo podés vender vos.');
    }
    const table = add('rival-stats', '');
    for (const [k, theirs, yours] of [
      ['Clientes hoy', `${r.sim.today.customers}`, `${this.game.branchSims.north.today.customers + this.game.branchSims.south.today.customers}`],
      ['Ganado hoy', `${lps(r.sim.today.earned)}`, `${lps(this.game.yourToday)}`],
    ]) {
      const row = document.createElement('div');
      row.className = 'summary-row';
      row.innerHTML = '<span></span><b></b><i></i>';
      row.children[0].textContent = k;
      row.children[1].textContent = theirs;
      row.children[2].textContent = `vos ${yours}`;
      table.append(row);
    }
    if (message) add('rival-msg', message);

    const actions = document.createElement('div');
    actions.className = 'buy-row';
    p.append(actions);
    if (this.game.canBuyOut(id)) {
      const input = document.createElement('input');
      input.className = 'offer-input';
      input.type = 'number';
      input.inputMode = 'numeric';
      input.min = '0';
      input.step = '50';
      input.placeholder = 'Tu oferta L';
      input.addEventListener('pointerdown', (e) => e.stopPropagation());
      actions.append(input);
      this.ui.button('Ofrecer', 'btn-buy', () => this.makeOffer(id, Number(input.value) || 0), actions);
    } else {
      add('buy-sub', 'Crecé hasta pegarte a ellos para hacer una oferta');
    }
    this.ui.button('Cerrar', 'btn-cancel', () => this.closeOffer(), actions);
  }

  private makeOffer(id: string, amount: number) {
    const r = this.game.rival(id);
    if (!r) return;
    if (amount > this.purse.money) return this.openRival(id, `Solo tenés ${lps(this.purse.money)}`);
    const reply = this.game.consider(r, amount, this.clock.day);
    if (reply.answer === 'yes') return this.completeBuyout(id, amount);
    if (reply.answer === 'sulking') return this.openRival(id, 'No te van a hablar hasta mañana.');
    if (reply.answer === 'no') return this.openRival(id, '¡Se ofendieron! No hablan hasta mañana.');
    // Counter-offer: accept it or walk away.
    this.openRival(id, `"No te alcanza. Lo vendemos en ${lps(reply.amount ?? 0)}."`);
    const row = this.panel?.querySelector('.buy-row');
    if (row && reply.amount) {
      const b = this.ui.button(`Aceptar ${lps(reply.amount)}`, 'btn-buy', () => this.completeBuyout(id, reply.amount!), row as HTMLElement);
      b.disabled = this.purse.money < reply.amount;
      row.prepend(b);
    }
  }

  private completeBuyout(id: string, price: number) {
    const r = this.game.rival(id);
    if (!r || !this.game.buyOut(r, price)) return;
    this.closeOffer();
    this.onPurchase();
    this.buildLabels();
    this.updateDoors();
    this.ui.hud.bumpMoney();
    sfx('coin');
    this.ui.toast('¡Trato hecho! Ese negocio ya es tuyo');
  }

  private closeOffer() {
    this.offer = null;
    this.panel?.remove();
    this.panel = null;
  }

  /** (Re)build the buy panel for the current offer. */
  private refreshPanel() {
    this.panel?.remove();
    this.panel = null;
    const offer = this.offer;
    if (!offer) return;

    const panel = this.ui.panel('buy-panel');
    this.panel = panel;
    const title = document.createElement('div');
    title.className = 'buy-title';
    title.textContent = offer.kind === 'pair' ? `Nueva sucursal · ${lps(offer.price)}` : `Lote vacío · ${lps(offer.price)}`;
    const sub = document.createElement('div');
    sub.className = 'buy-sub';
    const short = offer.price - this.purse.money;
    sub.textContent =
      short > 0
        ? `Te faltan ${lps(short)}`
        : offer.kind === 'pair'
          ? 'Cocina atrás, comedor a la calle'
          : offer.options.length > 1
            ? '¿Qué querés construir?'
            : `Aquí solo cabe ${KIND_NAME[offer.options[0]].toLowerCase()}`;
    panel.append(title, sub);

    const row = document.createElement('div');
    row.className = 'buy-row';
    panel.append(row);
    const choices: (BlockKind | undefined)[] = offer.kind === 'pair' ? [undefined] : offer.options;
    for (const kind of choices) {
      const label = kind ? KIND_NAME[kind] : 'Comprar los dos';
      const b = this.ui.button(label, 'btn-buy', () => this.purchase(kind), row);
      b.disabled = short > 0;
    }
    this.ui.button('Cancelar', 'btn-cancel', () => this.closeOffer(), row);
  }

  private purchase(kind?: BlockKind) {
    const offer = this.offer;
    if (!offer || this.purse.money < offer.price) return;
    this.purse.money -= offer.price;
    this.street.buy(offer, kind);
    this.onPurchase();
    this.closeOffer();
    this.buildLabels();
    this.updateDoors();
    this.ui.hud.bumpMoney();
    sfx('coin');
    this.ui.toast('¡Comprado! Tu negocio crece');
  }

  // ---------- Geometry ----------

  private clampScroll(s: number) {
    return Math.max(0, Math.min(MAX_SCROLL, s));
  }

  private lotX(lot: Lot) {
    return MARGIN_X + lot.col * LOT;
  }

  private lotAt(x: number, y: number): Lot | undefined {
    const col = Math.floor((x + this.scroll - MARGIN_X) / LOT);
    const row = ROW_Y.findIndex((ry) => y >= ry && y < ry + LOT);
    return this.street.lot(col, row);
  }

  /** Same-owner neighbours share a roof. Rows only join on the same side of the road. */
  private joinsOf(lot: Lot): Joins {
    const same = (col: number, row: number) => this.street.lot(col, row)?.owner?.id === lot.owner?.id;
    const north = lot.row < 2;
    const minRow = north ? 0 : 2;
    const maxRow = north ? 1 : 3;
    return {
      up: lot.row > minRow && same(lot.col, lot.row - 1),
      down: lot.row < maxRow && same(lot.col, lot.row + 1),
      left: same(lot.col - 1, lot.row),
      right: same(lot.col + 1, lot.row),
    };
  }

  // ---------- Input: drag to scroll, tap a lot ----------

  down(x: number) {
    this.press.press(x, 0, { x, scroll: this.scroll });
  }

  move(x: number) {
    const started = this.press.dragged(x, 0);
    if (started) this.dragFrom = started;
    if (this.dragFrom) this.scroll = this.clampScroll(this.dragFrom.scroll - (x - this.dragFrom.x));
  }

  up(x: number, y: number) {
    this.dragFrom = null;
    if (!this.press.tapped()) return;
    const lot = this.lotAt(x, y);
    if (!lot) return this.closeOffer();
    if (lot.owner?.player) this.enterBranch(sideOf(lot.row));
    else if (lot.owner) this.openRival(lot.owner.id);
    else this.openOffer(lot);
  }

  // ---------- Loop ----------

  update(dt: number) {
    this.time += dt;

    // Rivals are always busy; your chimneys smoke only while you cook.
    const heat = (side: Side) => {
      const pans = [...(this.kitchenOf(side)?.stations.values() ?? [])].flatMap((s) => s.slots).filter((b) => b.item);
      return { cooking: pans.length, burning: pans.some((b) => itemBurnt(b.item!)) };
    };
    const sides = { north: heat('north'), south: heat('south') };
    for (const lot of this.street.lots) {
      if (lot.kind !== 'kitchen' || !lot.owner) continue;
      const c = chimneyAt(lot, this.lotX(lot), ROW_Y[lot.row]);
      const h = sides[sideOf(lot.row)];
      if (!lot.owner.player) this.smoke.spray(dt, 1.5, c.x, c.y, false);
      else if (h.cooking) this.smoke.spray(dt, h.burning ? 8 : 2 + h.cooking, c.x, c.y, h.burning);
    }
    this.smoke.update(dt);
    this.life.update(dt);

    if (this.scroll !== this.placedFor) {
      this.placedFor = this.scroll;
      for (const { el, worldX } of this.labels) el.style.left = gp(worldX - this.scroll);
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    drawGround(ctx, VIEW_W, VIEW_H);
    drawRoad(ctx, ROAD_Y, ROAD_H, VIEW_W, this.scroll);

    const light = lightAt(this.clock.minutes);
    const lampsOn = light.lamps > 0.5;

    ctx.save();
    ctx.translate(-Math.round(this.scroll), 0);
    drawDrains(ctx, this.geo);
    for (const lot of this.street.lots) {
      const x = this.lotX(lot);
      const y = ROW_Y[lot.row];
      if (lot.owner) drawBuilding(ctx, x, y, lot, this.joinsOf(lot));
      else drawEmptyLot(ctx, x, y);
    }
    this.life.drawCars(ctx, lampsOn);
    this.life.drawPeople(ctx);
    drawLamps(ctx, this.geo, lampsOn);
    this.smoke.draw(ctx);
    ctx.restore();

    // Time of day: tint everything, then let the lights shine through.
    applyWash(ctx, light, 0, 0, VIEW_W, VIEW_H);
    // Sunlight colour of the hour (same as through the windows inside).
    const sun = windowLightAt(this.clock.minutes);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.1 * sun.power;
    ctx.fillStyle = sun.color;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
    ctx.save();
    ctx.translate(-Math.round(this.scroll), 0);
    if (light.lamps > 0) {
      drawLampGlow(ctx, this.geo, light.lamps);
      this.life.drawCarLights(ctx, light.lamps);
      this.drawLitWindows(ctx, light.lamps);
    }

    // Blinking outline on the lot(s) being offered.
    if (this.offer && Math.floor(this.time * 3) % 2 === 0) {
      const lots = this.offer.kind === 'pair' ? this.offer.lots : [this.offer.lot];
      for (const l of lots) {
        const x = this.lotX(l);
        const y = ROW_Y[l.row];
        ctx.strokeStyle = '#ffd75e';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, LOT - 2, LOT - 2);
      }
    }

    // Bouncing marker over your first place.
    const mine = this.street.lots.find((l) => l.owner?.player && l.kind === 'kitchen')!;
    drawArrow(ctx, this.lotX(mine) + LOT / 2, ROW_Y[mine.row] - 2 + Math.round(Math.abs(Math.sin(this.time * 4)) * 3));
    ctx.restore();

  }

  /** Warm light from shop windows and skylights after dark. */
  private drawLitWindows(ctx: CanvasRenderingContext2D, power: number) {
    for (const lot of this.street.lots) {
      if (!lot.owner || lot.kind !== 'messhall') continue;
      const x = this.lotX(lot);
      const y = ROW_Y[lot.row];
      const north = facesStreetDown(lot.row);
      // Skylights.
      for (const sx of [x + 14, x + 34]) glow(ctx, sx, y + (north ? 14 : 22), 6, power);
      // Shop-front windows and door, facing the street.
      if (lot.row === 1 && !this.joinsOf(lot).down) {
        const wy = y + LOT - 5;
        for (const wx of [x + 11, x + 24, x + 37]) glow(ctx, wx, wy, 7, power);
      }
    }
  }
}
