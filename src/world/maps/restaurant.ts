import type { MapData } from '../tilemap';

// Starter restaurant: kitchen block on top, dining block below.
// Both are 7 tiles wide so future expansion blocks can snap alongside.
// Legend lives in tiles.ts.
export const restaurant: MapData = {
  name: 'restaurant',
  rows: [
    'XXXXXXX', // kitchen
    'XXXXXXX',
    'FGCCCCC', // fridge + 6 station slots (1 stove, 5 counters; upgrade up to 3 stoves)
    ',,,,,,,',
    ',,,,,,,',
    'WWWKWWW', // dividing wall + door
    'P.....P', // dining hall
    'cTc.cTc', // 4 tables, 2 chairs each
    '.......',
    'cTc.cTc',
    '.......',
    '..EEE..', // entrance
  ],
};
