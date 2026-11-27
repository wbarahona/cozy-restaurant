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
import { StoveScene } from './scenes/stove';
import { CounterScene } from './scenes/counter';
import { StreetScene } from './scenes/street';
import { Street, type Side } from './street/model';
import type { Wallet } from './kitchen/economy';

const app = document.querySelector<HTMLDivElement>('#app')!;
const { canvas, ctx, ui: uiRoot } = createScreen(app);
const ui = new UI(uiRoot);

const street = new Street();
const purse: Wallet = { money: 0 };

let scene: Scene;
function go(next: Scene) {
  scene?.leave?.();
  ui.clear();
  scene = next;
  next.enter?.();
}

// One WorldScene per branch (side of the street), created when first visited.
// Only the branch you're in runs; the other one is frozen until you return.
const branches = new Map<Side, WorldScene>();
let active: WorldScene;

function branch(side: Side): WorldScene {
  let w = branches.get(side);
  if (!w) {
    const kitchen = new Kitchen();
    const back = () => go(w!);
    w = new WorldScene(street, side, kitchen, purse, ui, {
      openStove: (stove) => go(new StoveScene(kitchen, stove, ui, back)),
      openCounter: (counter) => go(new CounterScene(kitchen, counter, ui, back)),
      openStreet,
    });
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
    ),
  );
}

enterBranch('north');

listenPointer(app, canvas, () => scene, unlockAudio);

// The branch you're in keeps running whatever screen is open: patties keep
// cooking, customers keep waiting and arriving while you're at the stove.
let alarmCooldown = 0;
startLoop(
  (dt) => {
    active.kitchen.update(dt);
    alarmCooldown -= dt;
    if (active.kitchen.burning && alarmCooldown <= 0) {
      beep(2093);
      setTimeout(() => beep(1568), 120);
      alarmCooldown = 0.7;
    }
    active.update(dt);
    if (scene !== active) scene.update(dt);
  },
  () => scene.render(ctx),
);
