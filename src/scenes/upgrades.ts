import type { Scene } from '../engine/scene';
import type { UI } from '../ui/ui';
import type { Wallet } from '../kitchen/economy';
import { APPLIANCES, DISHES, dishStations, type DishId, type StationKind } from '../kitchen/menu';
import { lps } from '../ui/format';
import { dishIcon } from '../ui/icons';
import { drawBackdrop } from './closeup';

/** Mejoras: buy appliances for this branch's kitchen (each replaces a counter). */
export class UpgradesScene implements Scene {
  private readonly ui: UI;
  private readonly purse: Wallet;
  private readonly owned: () => StationKind[];
  private readonly buy: (kind: StationKind) => void;
  private readonly close: () => void;
  private panel: HTMLDivElement | null = null;

  constructor(ui: UI, purse: Wallet, owned: () => StationKind[], buy: (kind: StationKind) => void, close: () => void) {
    this.ui = ui;
    this.purse = purse;
    this.owned = owned;
    this.buy = buy;
    this.close = close;
  }

  get hud() {
    return { label: 'Cerrar', action: this.close };
  }

  enter() {
    this.build();
  }

  private build() {
    this.panel?.remove();
    const p = this.ui.panel('staff-panel');
    this.panel = p;
    const el = (cls: string, text = '') => {
      const d = document.createElement('div');
      d.className = cls;
      d.textContent = text;
      return d;
    };
    p.append(el('buy-title', 'Mejoras de cocina'), el('buy-sub', 'Cada aparato nuevo ocupa el lugar de un mostrador'));

    for (const kind of Object.keys(APPLIANCES) as StationKind[]) {
      const info = APPLIANCES[kind];
      const have = this.owned().includes(kind);
      const card = el('upgrade-card');
      const head = el('upgrade-head');
      head.append(el('staff-name', info.name));
      card.append(head);

      // Dishes this appliance makes possible.
      const uses = (Object.keys(DISHES) as DishId[]).filter((d) => dishStations(d).includes(kind) && !DISHES[d].signatureOf);
      const dishes = el('upgrade-dishes');
      for (const d of uses) {
        const tag = el('upgrade-dish');
        tag.append(dishIcon(d), DISHES[d].name);
        dishes.append(tag);
      }
      card.append(dishes);

      if (have) {
        head.append(el('upgrade-owned', '✓ Ya la tenés'));
      } else {
        const b = this.ui.button(`Comprar ${lps(info.price)}`, 'btn-buy', () => {
          if (this.purse.money < info.price) return;
          this.buy(kind);
          this.ui.hud.bumpMoney();
          this.ui.toast(`¡${info.name} instalada!`);
          this.build();
        }, head);
        b.disabled = this.purse.money < info.price;
      }
      p.append(card);
    }
  }

  update() {}

  render(ctx: CanvasRenderingContext2D) {
    drawBackdrop(ctx);
  }

  down() {}
  move() {}
  up() {}
}
