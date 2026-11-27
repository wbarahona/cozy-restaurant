import type { Scene } from '../engine/scene';
import { VIEW_W, VIEW_H } from '../engine/screen';
import { makeChefFrames } from '../entities/chefSprites';
import { Player } from '../entities/player';
import { Collision } from '../world/collision';
import { Doors } from '../world/doors';
import type { TileMap } from '../world/tilemap';
import { TILE } from '../world/tiles';
import type { Pt } from '../world/pathfind';
import type { UI } from '../ui/ui';
import { pattyBurnt, type Counter, type Kitchen, type Stove } from '../kitchen/model';
import { C, cookColor, drawAlarm, drawMiniBurger, rect, Smoke } from '../kitchen/draw';

export interface WorldActions {
  openStove(stove: Stove): void;
  openCounter(counter: Counter): void;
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
  private readonly chef: Player;
  private readonly smoke = new Smoke();
  private readonly offsetX: number;
  private readonly offsetY: number;
  private time = 0;
  private pressed = false;

  constructor(map: TileMap, kitchen: Kitchen, ui: UI, actions: WorldActions) {
    this.map = map;
    this.kitchen = kitchen;
    this.ui = ui;
    this.actions = actions;
    this.collision = new Collision(map);
    this.doors = new Doors(map);
    this.chef = new Player(3, 10, makeChefFrames(), this.collision);
    this.collision.add(this.chef);
    this.chef.onArrive = (faced) => faced && this.interact(faced);

    // No camera yet: just center the restaurant on screen.
    this.offsetX = Math.floor((VIEW_W - map.image.width) / 2);
    this.offsetY = Math.floor((VIEW_H - map.image.height) / 2);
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
      drawMiniBurger(ctx, ['bottomBun', 'patty', 'cheese', 'lettuce', 'topBun'], ox + x * TILE + 8, oy + y * TILE + 8, 8, burger.burnt);
    }

    // Fire alarm on the kitchen wall, above the first stove.
    const first = this.kitchen.stoves.values().next().value;
    if (first) drawAlarm(ctx, ox + first.x * TILE + 3, oy + 4, this.kitchen.burning, this.time);

    if (this.chef.tapped) this.drawTargetMarker(ctx, this.chef.tapped);

    const cx = Math.round(ox + this.chef.drawX * TILE);
    const cy = Math.round(oy + this.chef.drawY * TILE);
    ctx.drawImage(this.chef.sprite, cx, cy);
    if (this.kitchen.holding) {
      const bob = Math.round(Math.sin(this.time * 6));
      drawMiniBurger(ctx, ['bottomBun', 'patty', 'cheese', 'lettuce', 'topBun'], cx + 8, cy + bob, 10, this.kitchen.holding.burnt);
    }

    this.smoke.draw(ctx);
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
