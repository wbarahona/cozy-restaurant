import './reset.css';
import './base.css';
import './game.css';

import { createScreen, VIEW_W, VIEW_H } from './engine/screen';
import { startLoop } from './engine/loop';
import { listenPointer } from './engine/input';
import { TileMap } from './world/tilemap';
import { TILE } from './world/tiles';
import { restaurant } from './world/maps/restaurant';
import { makeChefFrames } from './entities/chefSprites';
import { Player } from './entities/player';
import { Collision } from './world/collision';

const app = document.querySelector<HTMLDivElement>('#app')!;
const { canvas, ctx } = createScreen(app);
const map = new TileMap(restaurant);
const collision = new Collision(map);
const chef = new Player(3, 10, makeChefFrames(), collision);
collision.add(chef);

// No camera yet: just center the restaurant on screen.
const offsetX = Math.floor((VIEW_W - map.image.width) / 2);
const offsetY = Math.floor((VIEW_H - map.image.height) / 2);

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

// Tap/drag anywhere: walk to that tile, or next to it if it's solid.
listenPointer(app, canvas, (px, py) => {
  const tx = clamp(Math.floor((px - offsetX) / TILE), 0, map.width - 1);
  const ty = clamp(Math.floor((py - offsetY) / TILE), 0, map.height - 1);
  chef.goTo(tx, ty);
});

let time = 0;

function drawTargetMarker(x: number, y: number) {
  // Four little blinking corners around the destination tile.
  if (Math.floor(time * 4) % 2) return;
  const px = offsetX + x * TILE;
  const py = offsetY + y * TILE;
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

startLoop(
  (dt) => {
    time += dt;
    chef.update(dt);
  },
  () => {
    ctx.fillStyle = '#1b1b1f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.drawImage(map.image, offsetX, offsetY);

    if (chef.tapped) drawTargetMarker(chef.tapped.x, chef.tapped.y);

    ctx.drawImage(
      chef.sprite,
      Math.round(offsetX + chef.drawX * TILE),
      Math.round(offsetY + chef.drawY * TILE),
    );
  },
);
