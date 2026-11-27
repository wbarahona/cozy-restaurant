import './reset.css';
import './base.css';
import './game.css';

import { createScreen } from './engine/screen';
import { startLoop } from './engine/loop';
import { listenPointer } from './engine/input';
import { beep, unlockAudio } from './engine/audio';
import type { Scene } from './engine/scene';
import { UI } from './ui/ui';
import { Kitchen } from './kitchen/model';
import { WorldScene } from './scenes/world';
import { StationScene } from './scenes/station';
import { APPLIANCES, cookableDishes, dishesUnlockingOn, type StationKind } from './kitchen/menu';
import { UpgradesScene } from './scenes/upgrades';
import { SplashScene } from './scenes/splash';
import { CounterScene } from './scenes/counter';
import { StreetScene, STREET_GEO } from './scenes/street';
import { Street, type Side } from './street/model';
import type { Wallet } from './kitchen/economy';
import { Clock, CLOSE } from './game/clock';
import { DayStats } from './game/stats';
import { SummaryScene } from './scenes/summary';
import { StreetLife } from './street/life';
import { Game } from './sim/game';
import { StaffScene } from './scenes/staff';
import { load, save, type GameState } from './game/save';
import { SECONDS_PER_MINUTE } from './game/clock';
import { applyWash, lightAt } from './game/lighting';
import { VIEW_W, VIEW_H } from './engine/screen';
import { HUD_H } from './ui/hud';

const app = document.querySelector<HTMLDivElement>('#app')!;
const { canvas, ctx, ui: uiRoot } = createScreen(app);
const ui = new UI(uiRoot);

const street = new Street();
const purse: Wallet = { money: 0 };
const clock = new Clock();
const stats = new DayStats();
// Rivals, hired chefs, and your branches while you're away.
const game = new Game(street, purse, stats);
// Cars and pedestrians, kept between street visits.
const streetLife = new StreetLife(STREET_GEO);

// Pick up where you left off (if there's a save), and keep saving as you play.
const state: GameState = { street, purse, clock, stats, game };
load(state);
setInterval(() => !summary && save(state), 10_000);
// Phones may close the tab at any time: save when it's hidden or closed.
document.addEventListener('visibilitychange', () => document.hidden && !summary && save(state));
window.addEventListener('pagehide', () => !summary && save(state));

let scene: Scene;
function go(next: Scene) {
  scene?.leave?.();
  ui.clear();
  scene = next;
  next.enter?.();
  ui.hud.setButton(next.hud);
}

/** Dishes a branch can make today: unlocked by day, signatures you've bought, and its appliances. */
const menu = (side: Side) => cookableDishes(clock.day, (rivalId) => !game.rival(rivalId), game.appliances[side]);

// One WorldScene per branch (side of the street), created when first visited.
// Only the branch you're in runs; the other one is frozen until you return.
const branches = new Map<Side, WorldScene>();
let active: WorldScene;

function branch(side: Side): WorldScene {
  let w = branches.get(side);
  if (!w) {
    const kitchen = new Kitchen();
    const back = () => go(w!);
    w = new WorldScene(
      street,
      side,
      kitchen,
      purse,
      ui,
      {
        openStation: (station) => go(new StationScene(kitchen, station, ui, back, menu(side))),
        openCounter: (counter) => go(new CounterScene(kitchen, counter, ui, back, menu(side))),
        openStreet,
        menu: () => menu(side),
        appliances: () => game.appliances[side],
        openUpgrades: () =>
          go(
            new UpgradesScene(
              ui,
              purse,
              () => game.appliances[side],
              (kind: StationKind) => {
                purse.money -= APPLIANCES[kind].price;
                game.appliances[side].push(kind);
                w!.rebuild();
              },
              back,
            ),
          ),
      },
      { clock, stats },
    );
    branches.set(side, w);
  }
  return w;
}

function enterBranch(side: Side) {
  active = branch(side);
  go(active);
}

function openStreet() {
  go(
    new StreetScene(
      purse,
      street,
      ui,
      () => go(active),
      () => branches.forEach((w) => w.rebuild()), // the building grew
      (side) => branches.get(side)?.kitchen,
      enterBranch,
      clock,
      streetLife,
      game,
      () => go(new StaffScene(game, street, purse, ui, openStreet)),
      toMainMenu,
    ),
  );
}

// Title screen first; tapping it starts the game (and the music).
let splash: SplashScene | null = null;

/** Show the title screen; the game is paused until you tap to continue. */
function showSplash(onStart: () => void) {
  splash = new SplashScene(ui, game.restaurantName, () => {
    splash = null;
    ui.hud.show(true);
    onStart();
  });
  ui.hud.show(false);
  go(splash);
}

/** Back to the title screen (saves first), then back to the branch you were in. */
function toMainMenu() {
  save(state);
  showSplash(() => go(active));
}

showSplash(() => enterBranch('north'));

listenPointer(app, canvas, () => scene, unlockAudio);

// Dev only: speed up the clock with ?speed=N in the URL (e.g. ?speed=30 makes
// a whole day last 1 minute). Only the clock speeds up, not cooking or walking.
const timeSpeed = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('speed')) || 1 : 1;

// Dev only (`npm run dev`): tap the clock to jump ahead one hour.
if (import.meta.env.DEV) {
  const clockEl = uiRoot.querySelector<HTMLElement>('.hud-clock')!;
  clockEl.style.pointerEvents = 'auto';
  clockEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    clock.minutes = Math.min(CLOSE, clock.minutes + 60);
  });
}

// 22:00: everyone goes home, the day's summary, then a new day at 7:00.
let summary: SummaryScene | null = null;
function closeUp() {
  branches.forEach((w) => w.closeForTheDay());
  stats.wages = game.payWages();
  game.lifetime.addDay(stats);
  // Saved as tomorrow morning, so a reload during the summary doesn't pay wages twice.
  save(state, true);
  summary = new SummaryScene(ui, clock.day, stats, () => {
    summary = null;
    clock.nextDay();
    stats.reset();
    game.newDay();
    go(active);
    // A new dish on the menu today? Tell the player (and what it needs).
    const fresh = dishesUnlockingOn(clock.day);
    if (fresh.length) active.announce(fresh);
  });
  go(summary);
}

// The branch you're in keeps running whatever screen is open: patties keep
// cooking, customers keep waiting and arriving while you're at the stove.
let alarmCooldown = 0;
startLoop(
  (dt) => {
    ui.hud.update(purse.money, clock.day, clock.time);
    if (splash) {
      splash.update(dt);
      return;
    }
    if (summary) {
      summary.update(dt);
      return;
    }
    clock.update(dt * timeSpeed);
    game.tick((dt * timeSpeed) / SECONDS_PER_MINUTE, active.side);
    if (clock.closed) return closeUp();

    active.kitchen.update(dt);
    alarmCooldown -= dt;
    if (active.kitchen.burning && alarmCooldown <= 0) {
      beep(2093);
      setTimeout(() => beep(1568), 120);
      alarmCooldown = 0.7;
    }
    active.update(dt);
    if (scene !== active) scene.update(dt);
    ui.hud.update(purse.money, clock.day, clock.time);
  },
  () => {
    scene.render(ctx);
    // Close-ups are indoors with the lights on: time of day only tints gently.
    // (The street and the restaurant view light themselves.)
    if (!(scene instanceof StreetScene) && !(scene instanceof WorldScene) && !summary) {
      applyWash(ctx, lightAt(clock.minutes, 0.35), 0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    }
    if (!splash) ui.hud.draw(ctx, clock.minutes >= 19 * 60);
  },
);
