import { makeSprite } from '../gfx/pixelart';
import * as art from './chefArt';

export type Dir = 'down' | 'up' | 'left' | 'right';

/** frames[dir] = [standing, step A, step B] */
export type WalkFrames = Record<Dir, HTMLCanvasElement[]>;

const mirror = (rows: readonly string[]) => rows.map((r) => [...r].reverse().join(''));

function walkFrames(name: string, body: readonly string[]) {
  return [art.LEGS_STAND, art.LEGS_STEP_A, art.LEGS_STEP_B].map((legs, i) =>
    makeSprite(`${name} ${i}`, [...body, ...legs], art.CHEF_PALETTE),
  );
}

export function makeChefFrames(): WalkFrames {
  return {
    down: walkFrames('chef down', art.BODY_DOWN),
    up: walkFrames('chef up', art.BODY_UP),
    left: walkFrames('chef left', art.BODY_LEFT),
    right: walkFrames('chef right', mirror(art.BODY_LEFT)),
  };
}
