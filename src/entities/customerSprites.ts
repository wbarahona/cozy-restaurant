import { makeSprite, mirror } from '../gfx/pixelart';
import * as art from './peopleArt';
import type { WalkFrames } from './walker';

export type Gender = 'male' | 'female';

/** Everything that makes one customer look different from the next. */
export interface Look {
  gender: Gender;
  hair: string;
  skin: number;
  hairColor: string;
  shirt: string;
  bottom: string;
  skirt: boolean;
}

export interface PersonSprites {
  walk: WalkFrames;
  sit: { left: HTMLCanvasElement; right: HTMLCanvasElement };
}

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export function randomLook(): Look {
  const gender: Gender = Math.random() < 0.5 ? 'male' : 'female';
  // Grey hair is the last colour in the list; make it a bit rarer.
  const hairColor = Math.random() < 0.1 ? art.HAIR_COLORS.at(-1)! : pick(art.HAIR_COLORS.slice(0, -1));
  return {
    gender,
    hair: pick(gender === 'male' ? art.MALE_HAIR : art.FEMALE_HAIR),
    skin: Math.floor(Math.random() * art.SKIN_TONES.length),
    hairColor,
    shirt: pick(art.SHIRTS),
    bottom: pick(art.BOTTOMS),
    skirt: gender === 'female' && Math.random() < 0.5,
  };
}

const cache = new Map<string, PersonSprites>();

/** Build (or reuse) all walking and sitting frames for a look. */
export function personSprites(look: Look): PersonSprites {
  const key = JSON.stringify(look);
  const cached = cache.get(key);
  if (cached) return cached;

  const [s, S] = art.SKIN_TONES[look.skin];
  const palette = { o: art.OUTLINE, s, S, h: look.hairColor, t: look.shirt, p: look.bottom };
  const hair = art.HAIR[look.hair];
  const legs = look.skirt ? art.SKIRT : art.PANTS;
  const poses = [legs.stand, legs.stepA, legs.stepB];

  const frames = (name: string, head: string[], body: string[], flip = false) =>
    poses.map((pose, i) => {
      const rows = [...head, ...body, ...pose];
      return makeSprite(`${look.hair} ${name} ${i}`, flip ? mirror(rows) : rows, palette);
    });

  const sitRows = [...hair.left, ...art.BODY_SIDE, ...(look.skirt ? art.SIT_SKIRT : art.SIT_PANTS)];

  const sprites: PersonSprites = {
    walk: {
      down: frames('down', hair.down, art.BODY_FRONT),
      up: frames('up', hair.up, art.BODY_FRONT),
      left: frames('left', hair.left, art.BODY_SIDE),
      right: frames('right', hair.left, art.BODY_SIDE, true),
    },
    sit: {
      left: makeSprite(`${look.hair} sit left`, sitRows, palette),
      right: makeSprite(`${look.hair} sit right`, mirror(sitRows), palette),
    },
  };
  cache.set(key, sprites);
  return sprites;
}
