// Customer sprites, assembled from parts: hair/head (10 rows) + body (2 rows)
// + legs (4 rows) = 16x16. Colours are swapped per customer:
//   o outline   s skin   S skin shade   h hair   t shirt   p trousers/skirt

export const OUTLINE = '#2b2321';

export const SKIN_TONES: readonly [string, string][] = [
  ['#f6d5b8', '#e0b394'],
  ['#f2c29b', '#d9a07a'],
  ['#d9a173', '#b98257'],
  ['#b97c50', '#98603a'],
  ['#8d5a3b', '#6f4429'],
  ['#5e3b28', '#4a2d1e'],
];

export const HAIR_COLORS = ['#3a3030', '#4a2f22', '#7a4b2c', '#e8c46a', '#c8642e', '#8a3324', '#b8b4ae'];

export const SHIRTS = ['#d9534f', '#4a90d9', '#5cb85c', '#f0ad4e', '#9b59b6', '#f5f0e6', '#3c4a63', '#e67ea8', '#2bb3a3', '#f4d03f'];

export const BOTTOMS = ['#3c4a63', '#2f2f35', '#7a5c3a', '#5d6d7e', '#8b2f3a', '#c7b28a'];

interface Hair {
  down: string[];
  up: string[];
  left: string[];
}

export const HAIR: Record<string, Hair> = {
  short: {
    down: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohssssssho...',
      '...osossssoso...',
      '...oSssssssSo...',
      '....oSssssSo....',
      '...otttttttto...',
    ],
    up: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...oShhhhhhSo...',
      '....oSssssSo....',
      '...otttttttto...',
    ],
    left: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...osshhhhhho...',
      '...osossShhho...',
      '...osssssShho...',
      '....osssssSo....',
      '....otttttto....',
    ],
  },
  spiky: {
    down: [
      '....o.o..o.o....',
      '...ohohoohoho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohssssssho...',
      '...osossssoso...',
      '...oSssssssSo...',
      '....oSssssSo....',
      '...otttttttto...',
    ],
    up: [
      '....o.o..o.o....',
      '...ohohoohoho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...oShhhhhhSo...',
      '....oSssssSo....',
      '...otttttttto...',
    ],
    left: [
      '....o.o..o.o....',
      '...ohohoohoho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...ohhhhhhhho...',
      '...osshhhhhho...',
      '...osossShhho...',
      '...osssssShho...',
      '....osssssSo....',
      '....otttttto....',
    ],
  },
  long: {
    down: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '..ohhhhhhhhhho..',
      '..ohhsssssshho..',
      '..ohsossssosho..',
      '..ohSssssssSho..',
      '..ohhSssssShho..',
      '..ohhtttttthho..',
    ],
    up: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
    ],
    left: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '...ohhhhhhhhho..',
      '...osshhhhhhho..',
      '...osossShhhho..',
      '...osssssShhho..',
      '....osssssShho..',
      '....otttttthho..',
    ],
  },
  bob: {
    down: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohsossssosho..',
      '..ohSssssssSho..',
      '..oohSssssShoo..',
      '...otttttttto...',
    ],
    up: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..oohhhhhhhhoo..',
      '...otttttttto...',
    ],
    left: [
      '................',
      '.....oooooo.....',
      '....ohhhhhho....',
      '...ohhhhhhhho...',
      '...ohhhhhhhhho..',
      '...ohhhhhhhhho..',
      '...osossShhhho..',
      '...osssssShhho..',
      '....osssssShoo..',
      '....otttttto....',
    ],
  },
};

export const MALE_HAIR = ['short', 'spiky'] as const;
export const FEMALE_HAIR = ['long', 'bob'] as const;

/** Arms + torso. Front and back look the same at this size. */
export const BODY_FRONT = ['..otttttttttto..', '..osttttttttso..'];
export const BODY_SIDE = ['....otttttto....', '....osttttto....'];

interface Legs {
  stand: string[];
  stepA: string[];
  stepB: string[];
}

export const PANTS: Legs = {
  stand: ['...otttttttto...', '....oppppppo....', '....opo..opo....', '....oo....oo....'],
  stepA: ['...otttttttto...', '....oppppppo....', '....opo..oo.....', '....oo..........'],
  stepB: ['...otttttttto...', '....oppppppo....', '.....oo..opo....', '..........oo....'],
};

export const SKIRT: Legs = {
  stand: ['...otttttttto...', '...oppppppppo...', '....os....so....', '....oo....oo....'],
  stepA: ['...otttttttto...', '...oppppppppo...', '....os..oo......', '....oo..........'],
  stepB: ['...otttttttto...', '...oppppppppo...', '......oo..so....', '..........oo....'],
};

/** Seated, facing left (mirrored for facing right): thighs forward, shins down. */
export const SIT_PANTS = ['....otttttto....', '.oppppppppo.....', '.opo............', '.oo.............'];
export const SIT_SKIRT = ['....otttttto....', '.oppppppppo.....', '.oso............', '.oo.............'];
