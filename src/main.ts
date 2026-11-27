import './reset.css';
import './base.css';
import './game.css';

import { createScreen } from './engine/screen';
import { startLoop } from './engine/loop';
import { listenPointer } from './engine/input';
import { beep, unlockAudio } from './engine/audio';
import type { Scene } from './engine/scene';
import { UI } from './ui/ui';
import { TileMap } from './world/tilemap';
import { restaurant } from './world/maps/restaurant';
import { Kitchen } from './kitchen/model';
import { WorldScene } from './scenes/world';
import { StoveScene } from './scenes/stove';
import { CounterScene } from './scenes/counter';
import { StreetScene } from './scenes/street';
import { Street } from './street/model';

const app = document.querySelector<HTMLDivElement>('#app')!;
const { canvas, ctx, ui: uiRoot } = createScreen(app);
const ui = new UI(uiRoot);

const map = new TileMap(restaurant);
const kitchen = new Kitchen(map);
const street = new Street();

let scene: Scene;
function go(next: Scene) {
  scene?.leave?.();
  ui.clear();
  scene = next;
  next.enter?.();
}

const backToWorld = () => go(world);
const world: WorldScene = new WorldScene(map, kitchen, ui, {
  openStove: (stove) => go(new StoveScene(kitchen, stove, ui, backToWorld)),
  openCounter: (counter) => go(new CounterScene(kitchen, counter, ui, backToWorld)),
  openStreet: () => go(new StreetScene(kitchen, street, ui, backToWorld)),
});
go(world);

listenPointer(app, canvas, () => scene, unlockAudio);

// The whole restaurant keeps running whatever screen is open: patties keep
// cooking, customers keep waiting and arriving while you're at the stove.
let alarmCooldown = 0;
startLoop(
  (dt) => {
    kitchen.update(dt);
    alarmCooldown -= dt;
    if (kitchen.burning && alarmCooldown <= 0) {
      beep(2093);
      setTimeout(() => beep(1568), 120);
      alarmCooldown = 0.7;
    }
    world.update(dt);
    if (scene !== world) scene.update(dt);
  },
  () => scene.render(ctx),
);
