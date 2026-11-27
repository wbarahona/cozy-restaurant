import { makeSprite, mirror } from '../gfx/pixelart';
import * as art from './chefArt';

import type { WalkFrames } from './walker';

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
