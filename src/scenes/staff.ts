import { lps } from '../ui/format';
import type { Scene } from '../engine/scene';
import type { UI } from '../ui/ui';
import type { Wallet } from '../kitchen/economy';
import type { Side, Street } from '../street/model';
import { CHEF_TIERS, type Tier } from '../sim/business';
import type { Game } from '../sim/game';
import { drawBackdrop } from './closeup';
import { chefIcon, starIcons } from '../ui/icons';

const BRANCH_NAME: Record<Side, string> = { north: 'Principal', south: 'Enfrente' };

/** Hire chefs, send them to a branch, or let them go. */
export class StaffScene implements Scene {
  private readonly game: Game;
  private readonly street: Street;
  private readonly purse: Wallet;
  private readonly ui: UI;
  private readonly close: () => void;
  private panel: HTMLDivElement | null = null;

  constructor(game: Game, street: Street, purse: Wallet, ui: UI, close: () => void) {
    this.game = game;
    this.street = street;
    this.purse = purse;
    this.ui = ui;
    this.close = close;
  }

  get hud() {
    return { label: 'Cerrar', action: this.close };
  }

  enter() {
    this.build();
  }

  private branches(): Side[] {
    return (['north', 'south'] as const).filter((s) => this.street.origin[s] !== undefined);
  }

  private el(tag: string, cls: string, text = '') {
    const e = document.createElement(tag);
    e.className = cls;
    e.textContent = text;
    return e;
  }

  /** (Re)build the whole panel; called after every change. */
  private build() {
    this.panel?.remove();
    const p = this.ui.panel('staff-panel');
    this.panel = p;
    const g = this.game;

    p.append(this.el('div', 'buy-title', 'Personal'));
    p.append(this.el('div', 'buy-sub', `Sueldos ${lps(g.wages)}/día · los cocineros atienden cuando usted no está`));

    // Room per branch.
    const rooms = this.el('div', 'staff-rooms');
    for (const side of this.branches()) {
      rooms.append(this.el('span', '', `${BRANCH_NAME[side]}: ${g.crew(side).length}/${g.room(side)}`));
    }
    p.append(rooms);

    // Your chefs.
    const list = this.el('div', 'staff-list');
    if (!g.chefs.length) list.append(this.el('div', 'staff-empty', 'Todavía no hay cocineros. Contrate uno abajo.'));
    for (const chef of g.chefs) {
      const row = this.el('div', 'staff-row');
      // Chef icon, then name with their stars underneath.
      const who = this.el('div', 'staff-who');
      const label = this.el('div', 'staff-label');
      label.append(this.el('span', 'staff-name', chef.name), starIcons(chef.tier));
      who.append(chefIcon(), label);
      row.append(who);
      const btns = this.el('div', 'staff-btns');
      for (const side of [...this.branches(), null] as (Side | null)[]) {
        const b = this.ui.button(side ? BRANCH_NAME[side] : 'Libre', 'btn-chip', () => {
          if (!g.assign(chef.id, side)) this.ui.toast(`${side ? BRANCH_NAME[side] : ''} ya está lleno (2 cocineros por cocina)`);
          this.build();
        }, btns);
        if (chef.branch === side) b.classList.add('on');
      }
      this.ui.button('Despedir', 'btn-chip btn-fire', () => {
        g.fire(chef.id);
        this.build();
      }, btns);
      row.append(btns);
      list.append(row);
    }
    p.append(list);

    // Hiring.
    p.append(this.el('div', 'staff-hire-title', 'Contratar'));
    const hire = this.el('div', 'staff-hire');
    for (const tier of [1, 2, 3] as Tier[]) {
      const t = CHEF_TIERS[tier];
      const card = this.el('div', 'staff-card');
      const st = this.el('div', 'staff-stars');
      st.append(starIcons(tier));
      card.append(st);
      card.append(this.el('div', 'staff-info', `${t.perHour} platos/h · propina ${lps(t.tip)}`));
      card.append(this.el('div', 'staff-info', `${lps(t.wage)}/día`));
      const b = this.ui.button(`${lps(t.hire)}`, 'btn-buy', () => {
        const chef = g.hire(tier);
        if (chef) {
          this.ui.hud.bumpMoney();
          this.ui.toast(`¡${chef.name} ya es del equipo! Asígnele una sucursal`);
        }
        this.build();
      }, card);
      b.disabled = this.purse.money < t.hire;
      hire.append(card);
    }
    p.append(hire);
  }

  update() {}

  render(ctx: CanvasRenderingContext2D) {
    drawBackdrop(ctx);
  }

  down() {}
  move() {}
  up() {}
}
