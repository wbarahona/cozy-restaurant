// The street: a row of lots on each side. Each lot holds one block — a
// kitchen or a dining hall (messhall) — the same size as the player's own
// blocks. Dining halls face the street; kitchens sit behind them.
//
//   row 0  kitchens        (north side)
//   row 1  dining halls    (north side, facing the street)
//   ======= street =======
//   row 2  dining halls    (south side, facing the street)
//   row 3  kitchens        (south side)

export const STREET_NAME = '27 Calle, San Pedro Sula';
export const COLUMNS = 7;

export type BlockKind = 'kitchen' | 'messhall';

export interface Owner {
  id: string;
  name: string;
  roof: string;
  roofDark: string;
  player?: boolean;
}

export const PLAYER: Owner = { id: 'player', name: 'You', roof: '#c8553d', roofDark: '#9c3f2c', player: true };

// Rival restaurants. (Ids are internal and kept stable for saved games.)
export const RIVALS: Owner[] = [
  { id: 'pollos', name: 'Pollo Poder', roof: '#e0a02f', roofDark: '#b07a1c' },
  { id: 'tacos', name: 'Baleadas Rápidas', roof: '#3d9a6a', roofDark: '#2c7550' },
  { id: 'dogs', name: 'Restaurante Ni Fang', roof: '#4a78b8', roofDark: '#355a8c' },
];

export interface Lot {
  col: number;
  row: number;
  owner: Owner | null;
  kind: BlockKind | null;
}

const rival = (id: string) => RIVALS.find((r) => r.id === id)!;

/** Starting street, from the design diagram. */
const BUILT: { col: number; row: number; owner: Owner; kind: BlockKind }[] = [
  { col: 0, row: 0, owner: rival('pollos'), kind: 'kitchen' },
  { col: 0, row: 1, owner: rival('pollos'), kind: 'messhall' },
  { col: 3, row: 0, owner: PLAYER, kind: 'kitchen' },
  { col: 3, row: 1, owner: PLAYER, kind: 'messhall' },
  // South side: one rival at each end.
  { col: 0, row: 2, owner: rival('tacos'), kind: 'messhall' },
  { col: 0, row: 3, owner: rival('tacos'), kind: 'kitchen' },
  { col: 6, row: 2, owner: rival('dogs'), kind: 'messhall' },
  { col: 6, row: 3, owner: rival('dogs'), kind: 'kitchen' },
];

export function makeLots(): Lot[] {
  const lots: Lot[] = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < COLUMNS; col++) {
      const b = BUILT.find((x) => x.col === col && x.row === row);
      lots.push({ col, row, owner: b?.owner ?? null, kind: b?.kind ?? null });
    }
  }
  return lots;
}

/** Which side of the lot faces the street. */
export const facesStreetDown = (row: number) => row < 2;
