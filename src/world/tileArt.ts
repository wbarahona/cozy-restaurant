// 16x16 tile art. One character = one pixel, '.' = transparent.
// Edit freely — rows must stay exactly 16 characters wide.

export const TILE_PALETTE = {
  o: '#3b2a20', // outline
  a: '#c98e5a', // floor wood
  b: '#a86f42', // floor plank lines
  c: '#dba46f', // floor highlight
  p: '#f3e3c3', // wallpaper
  q: '#e8d3ab', // wallpaper stripe
  d: '#6e4528', // dark wood
  e: '#9a6a40', // wood
  f: '#b9844f', // door wood
  g: '#9fd3e6', // glass
  h: '#e3f5fa', // glass shine
  m: '#a8693a', // table top
  l: '#c4854f', // table highlight
  n: '#7f4b2a', // table front
  r: '#c8553d', // cushion / rug
  s: '#e07a5f', // cushion / rug light
  L: '#5a9e4b', // leaf
  D: '#3f7a3a', // leaf dark
  H: '#8cc56d', // leaf light
  k: '#c2703d', // pot
  j: '#9c5530', // pot shade
  x: '#f4efe6', // kitchen floor light
  y: '#cfd8d3', // kitchen floor dark
  u: '#f7f4ee', // kitchen wall tile
  z: '#d9d4ca', // kitchen wall grout
  i: '#e8eef0', // fridge
  v: '#b8c4c9', // fridge shade
  S: '#c9d1d4', // steel top
  M: '#8d969b', // metal
  N: '#4a4f54', // grill dark
  B: '#2c2f33', // grill grate
  Q: '#d6cfc2', // pavement
  Z: '#d9a440', // frying oil
  R: '#bdb5a6', // pavement joints
} as const;

export const FLOOR = [
  'cccccccccccbcccc',
  'aaaaaaaaaaabaaaa',
  'aaaaaaaaaaabaaaa',
  'bbbbbbbbbbbbbbbb',
  'ccccbccccccccccc',
  'aaaabaaaaaaaaaaa',
  'aaaabaaaaaaaaaaa',
  'bbbbbbbbbbbbbbbb',
  'ccccccccbccccccc',
  'aaaaaaaabaaaaaaa',
  'aaaaaaaabaaaaaaa',
  'bbbbbbbbbbbbbbbb',
  'cbcccccccccccccc',
  'abaaaaaaaaaaaaaa',
  'abaaaaaaaaaaaaaa',
  'bbbbbbbbbbbbbbbb',
];

export const WALL = Array.from({ length: 16 }, () => 'ppqpppppppqppppp');

export const WINDOW = [
  '................',
  '................',
  '..dddddddddddd..',
  '..dhhgggdggggd..',
  '..dhggggdggggd..',
  '..dgggggdggggd..',
  '..dddddddddddd..',
  '..dgggggdhgggd..',
  '..dgggggdggggd..',
  '..dgggggdggggd..',
  '..dddddddddddd..',
  '.eeeeeeeeeeeeee.',
  '................',
  '................',
  '................',
  '................',
];

export const DOOR = [
  '.dddddddddddddd.',
  '.dffffffffffffd.',
  '.dffffffffffffd.',
  '.dffffooooffffd.',
  '.dfffoghhgofffd.',
  '.dfffogghgofffd.',
  '.dfffoggggofffd.',
  '.dffffooooffffd.',
  '.dffffffffffffd.',
  '.deeeeeeeeeeeed.',
  '.dffffffffffffd.',
  '.dffffffffffffd.',
  '.dffffffffffffd.',
  '.dffffffffffffd.',
  '.dffffffffffffd.',
  '.dffffffffffffd.',
];

export const TABLE = [
  '................',
  '................',
  '.oooooooooooooo.',
  'ollllllllllllllo',
  'ommmmmmmmmmmmmmo',
  'ommmmmmmmmmmmmmo',
  'ommmmmmmmmmmmmmo',
  'ommmmmmmmmmmmmmo',
  'ommmmmmmmmmmmmmo',
  'ommmmmmmmmmmmmmo',
  'onnnnnnnnnnnnnno',
  'oooooooooooooooo',
  '.on..........no.',
  '.on..........no.',
  '.oo..........oo.',
  '................',
];

export const CHAIR = [
  // Seen from the side, backrest on the left (sits facing right).
  '................',
  '................',
  '...ooo..........',
  '...omo..........',
  '...omo..........',
  '...omo..........',
  '...omo..........',
  '...omoooooooo...',
  '...omssssssso...',
  '...omrrrrrrro...',
  '...onnnnnnnno...',
  '...oooooooooo...',
  '...on......no...',
  '...on......no...',
  '...oo......oo...',
  '................',
];

export const PLANT = [
  '......oooo......',
  '....ooHHLLoo....',
  '...oHHLLLDLLo...',
  '..oHLLLDLLLLLo..',
  '.oHLLDLLLLDLLLo.',
  '.oLLDLLLHLLDLLo.',
  '.oLDLLLDLLLLDLo.',
  '..oLLDLLLDLLLo..',
  '...ooDLLLDLoo...',
  '...oooooooooo...',
  '...okkkkkkkko...',
  '....okkkkkko....',
  '....okkkkkko....',
  '....ojjjjjjo....',
  '.....oooooo.....',
  '................',
];

export const MAT = [
  '................',
  '................',
  'oooooooooooooooo',
  'rrrrrrrrrrrrrrrr',
  'rsrsrsrsrsrsrsrs',
  'rrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrr',
  'rsrsrsrsrsrsrsrs',
  'rrrrrrrrrrrrrrrr',
  'oooooooooooooooo',
  '................',
  '................',
];

// ---------- Kitchen ----------

export const KITCHEN_FLOOR = [
  ...Array.from({ length: 8 }, () => 'xxxxxxxxyyyyyyyy'),
  ...Array.from({ length: 8 }, () => 'yyyyyyyyxxxxxxxx'),
];

const brickA = ['zzzzzzzzzzzzzzzz', 'zuuuuuuuzuuuuuuu', 'zuuuuuuuzuuuuuuu', 'zuuuuuuuzuuuuuuu'];
const brickB = ['zzzzzzzzzzzzzzzz', 'uuuuzuuuuuuuzuuu', 'uuuuzuuuuuuuzuuu', 'uuuuzuuuuuuuzuuu'];
export const KITCHEN_WALL = [...brickA, ...brickB, ...brickA, ...brickB];

// 16 wide, 24 tall: stands against the wall, its top peeking over it (3/4 view).
export const FRIDGE = [
  '.oooooooooooooo.',
  'oiiiiiiiiiiiiiio',
  'oiiiiiiiiiiiiiio',
  'oooooooooooooooo',
  'oiiiiiiiiiiiiivo',
  'oiiiiiiiiiiioivo',
  'oiiiiiiiiiiioivo',
  'oiiiiiiiiiiiiivo',
  'oiiiiiiiiiiiiivo',
  'ovvvvvvvvvvvvvvo',
  'oiiiiiiiiiiiiivo',
  'oiiiiiiiiiiioivo',
  'oiiiiiiiiiiioivo',
  'oiiiiiiiiiiioivo',
  'oiiiiiiiiiiioivo',
  'oiiiiiiiiiiiiivo',
  'oiiiiiiiiiiiiivo',
  'oiiiiiiiiiiiiivo',
  'oiiiiiiiiiiiiivo',
  'oiiiiiiiiiiiiivo',
  'ovvvvvvvvvvvvvvo',
  'oooooooooooooooo',
  '.oo..........oo.',
  '................',
]

// 16 wide, 30 tall: an extractor hood and duct on the wall (rows 0-13),
// then the stove flush against the wall: grill top, then the oven front.
export const GRILL = [
  '.....oMMMMo.....',
  '.....oSMMMo.....',
  '.....oSMMMo.....',
  '.....oSMMMo.....',
  '.....oSMMMo.....',
  '.....oSMMMo.....',
  '...oooooooooo...',
  '..oSSSSSSSSSSo..',
  '.oSSSSSSSSSSSSo.',
  'oSSSSSSSSSSSSSSo',
  'oMMMMMMMMMMMMMMo',
  'oooooooooooooooo',
  '................',
  '................',
  'oooooooooooooooo',
  'oNBNBNBNBNBNBNNo',
  'oNBNBNBNBNBNBNNo',
  'oNBNBNBNBNBNBNNo',
  'oNBNBNBNBNBNBNNo',
  'oNNNNNNNNNNNNNNo',
  'oMMMMMMMMMMMMMMo',
  'oooooooooooooooo',
  'oMMNMMMMMMMMNMMo',
  'oMooooooooooooMo',
  'oMoNNNNNNNNNNoMo',
  'oMoNNNNNNNNNNoMo',
  'oMooooooooooooMo',
  'oMMMMMMMMMMMMMMo',
  'oooooooooooooooo',
  '................',
]

// Flush against the wall: worktop (rows 0-6), then the cabinet front.
export const COUNTER = [
  'oooooooooooooooo',
  'oSSSSSSSSSSSSSSo',
  'oSSSSSSSSSSSSSSo',
  'oSSSSSSSSSSSSSSo',
  'oSSSSSSSSSSSSSSo',
  'oSSSSSSSSSSSSSSo',
  'oMMMMMMMMMMMMMMo',
  'oooooooooooooooo',
  'offffffffffffffo',
  'offffffooffffffo',
  'offffffffffffffo',
  'offffffffffffffo',
  'offffffffffffffo',
  'oeeeeeeeeeeeeeeo',
  'oooooooooooooooo',
  '................',
]

// ---------- Swinging door animation ----------
// The panel swings toward the hinge (left), revealing the kitchen floor behind.
// Same frame/edges as DOOR so the frames line up exactly.

export const DOOR_AJAR = [
  '.dddddddddddddd.',
  '.dfffffffyyyyyd.',
  '.dfffffffyyyyyd.',
  '.dffoooffyyyyyd.',
  '.dffohoffyyyyyd.',
  '.dffogoffyyyyyd.',
  '.dffogoffyyyyyd.',
  '.dffoooffyyyyyd.',
  '.dfffffffxxxxxd.',
  '.deeeeeeexxxxxd.',
  '.dfffffffxxxxxd.',
  '.dfffffffxxxxxd.',
  '.dfffffffxxxxxd.',
  '.dfffffffxxxxxd.',
  '.dfffffffxxxxxd.',
  '.dfffffffxxxxxd.',
];

export const DOOR_OPEN = [
  '.dddddddddddddd.',
  '.dfexxxxyyyyyyd.',
  '.dfexxxxyyyyyyd.',
  '.dfexxxxyyyyyyd.',
  '.dfexxxxyyyyyyd.',
  '.dfexxxxyyyyyyd.',
  '.dfexxxxyyyyyyd.',
  '.dfexxxxyyyyyyd.',
  '.dfeyyyyxxxxxxd.',
  '.dfeyyyyxxxxxxd.',
  '.dfeyyyyxxxxxxd.',
  '.dfeyyyyxxxxxxd.',
  '.dfeyyyyxxxxxxd.',
  '.dfeyyyyxxxxxxd.',
  '.dfeyyyyxxxxxxd.',
  '.dfeyyyyxxxxxxd.',
];

// ---------- Partition wall (kitchen | dining hall, seen from above) ----------
// Flush with the kitchen side of the tile (this version: kitchen on the left;
// tiles.ts mirrors it for a kitchen on the right).

export const VWALL = Array.from({ length: 16 }, () => 'oppqpo..........');

export const VDOOR = [
  'oppqpo..........',
  'oppqpo..........',
  'oooooo..........',
  ...Array.from({ length: 10 }, () => '................'),
  'oooooo..........',
  'oppqpo..........',
  'oppqpo..........',
];

/**
 * Where a partition meets the kitchen's front wall: that wall carries on under
 * the partition (trim, wallpaper, baseboard), ending in an outline.
 */
export const WALL_END = [
  'dddddo..........',
  'eeeeeo..........',
  ...Array.from({ length: 11 }, () => 'ppqppo..........'),
  'eeeeeo..........',
  'dddddo..........',
  'dddddo..........',
];

/** Top end of a partition, capped, running alongside a kitchen wall (south-side branches). */
export const VWALL_TOP = ['oooooo..........', ...Array.from({ length: 15 }, () => 'oppqpo..........')];

/** Big street-facing window, 2x2 tiles, drawn over a wall (matches the street view). */
export const BIG_WINDOW = [
  '................................',
  '................................',
  '................................',
  '.....dddddddddddddddddddddd.....',
  '.....dhgggggggggggggggggggd.....',
  '.....dhhggggggggggggggggggd.....',
  '.....dghhgggggggggggggggggd.....',
  '.....dgghhggggggggggggggggd.....',
  '.....dhgghhgggggggggggggggd.....',
  '.....dghgghhggggggggggggggd.....',
  '.....dgghgghhgggggggggggggd.....',
  '.....dggghgghhggggggggggggd.....',
  '.....dgggghgghggggggggggggd.....',
  '.....dggggghggggggggggggggd.....',
  '.....dgggggghgggggggggggggd.....',
  '.....dggggggghggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dggggggggggggggggggggd.....',
  '.....dddddddddddddddddddddd.....',
  '....eeeeeeeeeeeeeeeeeeeeeeee....',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
];

// Entrance door: same swing, but the pavement outside shows through.
export const DOOR_AJAR_STREET = [
  '.dddddddddddddd.',
  '.dfffffffQQQQQd.',
  '.dfffffffQQQQQd.',
  '.dffoooffQQQQQd.',
  '.dffohoffQQQQQd.',
  '.dffogoffRRRRRd.',
  '.dffogoffQQQRQd.',
  '.dffoooffQQQRQd.',
  '.dfffffffQQQRQd.',
  '.deeeeeeeQQQRQd.',
  '.dfffffffQQQRQd.',
  '.dfffffffRRRRRd.',
  '.dfffffffQQQQQd.',
  '.dfffffffQQQQQd.',
  '.dfffffffQQQQQd.',
  '.dfffffffQQQQQd.',
];

export const DOOR_OPEN_STREET = [
  '.dddddddddddddd.',
  '.dfeQQQQRQQQQQd.',
  '.dfeQQQQRQQQQQd.',
  '.dfeQQQQRQQQQQd.',
  '.dfeQQQQRQQQQQd.',
  '.dfeRRRRRRRRRRd.',
  '.dfeRQQQQQQQRQd.',
  '.dfeRQQQQQQQRQd.',
  '.dfeRQQQQQQQRQd.',
  '.dfeRQQQQQQQRQd.',
  '.dfeRQQQQQQQRQd.',
  '.dfeRRRRRRRRRRd.',
  '.dfeQQQQRQQQQQd.',
  '.dfeQQQQRQQQQQd.',
  '.dfeQQQQRQQQQQd.',
  '.dfeQQQQRQQQQQd.',
];

// Comal: a round iron griddle set into a counter (flush against the wall).
export const COMAL = [
  'oooooooooooooooo',
  'oSSSSSSSSSSSSSSo',
  'oSSooooooooooSSo',
  'oSoNNNNNNNNNNoSo',
  'oSoNBNNNNNNBNoSo',
  'oSoNNNNNNNNNNoSo',
  'oSSooooooooooSSo',
  'oooooooooooooooo',
  'offffffffffffffo',
  'offffffooffffffo',
  'offffffffffffffo',
  'offffffffffffffo',
  'offffffffffffffo',
  'oeeeeeeeeeeeeeeo',
  'oooooooooooooooo',
  '................',
];

// Freidora: a steel fryer with a vat of oil and basket handles.
export const FREIDORA = [
  'oooooooooooooooo',
  'oMMMMMMMMMMMMMMo',
  'oMooooooooooooMo',
  'oMoZZZZZZZZZZoMo',
  'oMoZoZZZZZoZZoMo',
  'oMoZZZZZZZZZZoMo',
  'oMooooooooooooMo',
  'oooooooooooooooo',
  'oMMMMMMMMMMMMMMo',
  'oMMNMMMMMMMMNMMo',
  'oMMMMMMMMMMMMMMo',
  'oMMMMMMMMMMMMMMo',
  'oMMMMMMMMMMMMMMo',
  'oMMMMMMMMMMMMMMo',
  'oooooooooooooooo',
  '................',
];
