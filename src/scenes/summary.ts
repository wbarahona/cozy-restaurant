import { lps } from '../ui/format';
import type { Scene } from '../engine/scene';
import { VIEW_W, VIEW_H } from '../engine/screen';
import type { UI } from '../ui/ui';
import type { DayStats } from '../game/stats';
import { C, rect } from '../kitchen/draw';
import { chomprLogo, ratingStars } from '../ui/icons';

/** Closing time: a quiet night view and the day's numbers. */
export class SummaryScene implements Scene {
  private readonly ui: UI;
  private readonly day: number;
  private readonly stats: DayStats;
  private readonly onNextDay: () => void;
  private time = 0;

  constructor(ui: UI, day: number, stats: DayStats, onNextDay: () => void) {
    this.ui = ui;
    this.day = day;
    this.stats = stats;
    this.onNextDay = onNextDay;
  }

  enter() {
    const s = this.stats;
    const panel = this.ui.panel('summary-panel');
    const rows: [string, string][] = [
      ['Clientes atendidos', `${s.served}`],
      ['Ganado', `${lps(s.earned)}`],
      ['Propinas (incluidas)', `${lps(s.tips)}`],
      ['Platos quemados', `${s.burnt}`],
      ['Se fueron enojados', `${s.grumpy}`],
      ['Sueldos', `-${lps(s.wages)}`],
      ['Ganancia', `${lps(s.earned - s.wages)}`],
    ];
    panel.innerHTML = `<div class="summary-title">¡Se acabó el día ${this.day}!</div><div class="summary-sub">Cerramos a las 10:00 pm · a descansar</div>`;
    const list = document.createElement('div');
    list.className = 'summary-list';
    for (const [k, v] of rows) {
      const row = document.createElement('div');
      row.className = 'summary-row';
      row.innerHTML = `<span></span><b></b>`;
      row.children[0].textContent = k;
      row.children[1].textContent = v;
      list.append(row);
    }
    // Your Chompr rating for the day.
    const review = document.createElement('div');
    review.className = 'summary-row chompr-row';
    const label = document.createElement('span');
    label.className = 'chompr';
    label.append(chomprLogo(), 'calificación');
    const score = document.createElement('b');
    score.className = 'chompr';
    const num = document.createElement('span');
    num.textContent = s.reviews ? s.rating.toFixed(1) : '–';
    score.append(ratingStars(s.rating), num);
    review.append(label, score);
    list.prepend(review);
    panel.append(list);
    const actions = document.createElement('div');
    actions.className = 'buy-row';
    panel.append(actions);
    this.ui.button(`Abrir el día ${this.day + 1}`, 'btn-buy', this.onNextDay, actions);
  }

  update(dt: number) {
    this.time += dt;
  }

  render(ctx: CanvasRenderingContext2D) {
    // Night sky with twinkling stars.
    rect(ctx, 0, 0, VIEW_W, VIEW_H, '#1c2340');
    for (let i = 0; i < 40; i++) {
      const x = (i * 53) % VIEW_W;
      const y = 24 + ((i * 97) % (VIEW_H - 40));
      if (Math.sin(this.time * 2 + i) > -0.3) rect(ctx, x, y, 1, 1, i % 5 ? '#c9d1ff' : C.white);
    }
  }

  down() {}
  move() {}
  up() {}
}
