// The Honduran menu: what gets cooked where, what's cold from the fridge,
// and how each dish is assembled at the counter (in order).

export type StationKind = 'estufa' | 'comal' | 'freidora';

/** Things cooked at a station before going on a plate. */
export type CookId = 'tortilla' | 'carne' | 'huevo' | 'pollo' | 'tajadas' | 'tostada' | 'maduro' | 'polloAsado' | 'arroz' | 'chopSuey' | 'wantan';

/** Cold ingredients, straight from the fridge (unlimited). */
export type ColdId = 'frijoles' | 'queso' | 'mantequilla' | 'repollo' | 'salsaRoja' | 'salsaBlanca' | 'encurtido' | 'aguacate' | 'limon' | 'mostaza' | 'verduras' | 'soya';

export type IngredientId = CookId | ColdId;

export interface Cookable {
  name: string;
  station: StationKind;
  /** 2 = cook both sides (tap to flip); 1 = one go (the fryer). */
  sides: 1 | 2;
  /** Seconds per side until done, and until burnt. */
  done: number;
  burn: number;
}

export const COOKABLES: Record<CookId, Cookable> = {
  tortilla: { name: 'Tortilla', station: 'comal', sides: 2, done: 4, burn: 11 },
  carne: { name: 'Carne asada', station: 'estufa', sides: 2, done: 5, burn: 13 },
  huevo: { name: 'Huevo', station: 'estufa', sides: 2, done: 3, burn: 10 },
  polloAsado: { name: 'Pollo asado', station: 'estufa', sides: 2, done: 6, burn: 14 },
  arroz: { name: 'Arroz', station: 'estufa', sides: 2, done: 4, burn: 12 },
  chopSuey: { name: 'Chop suey', station: 'estufa', sides: 2, done: 4, burn: 12 },
  pollo: { name: 'Pollo frito', station: 'freidora', sides: 1, done: 8, burn: 16 },
  tajadas: { name: 'Tajadas', station: 'freidora', sides: 1, done: 5, burn: 12 },
  tostada: { name: 'Tostada', station: 'freidora', sides: 1, done: 4, burn: 10 },
  maduro: { name: 'Maduro', station: 'freidora', sides: 1, done: 5, burn: 12 },
  wantan: { name: 'Wantán', station: 'freidora', sides: 1, done: 4, burn: 10 },
};

export const COLD_NAMES: Record<ColdId, string> = {
  frijoles: 'Frijoles',
  queso: 'Queso',
  mantequilla: 'Mantequilla',
  repollo: 'Repollo',
  salsaRoja: 'Salsa roja',
  salsaBlanca: 'Salsa blanca',
  encurtido: 'Encurtido',
  aguacate: 'Aguacate',
  limon: 'Limón',
  mostaza: 'Mostaza',
  verduras: 'Verduras',
  soya: 'Salsa soya',
};

export const isCooked = (id: IngredientId): id is CookId => id in COOKABLES;
export const ingredientName = (id: IngredientId) => (isCooked(id) ? COOKABLES[id].name : COLD_NAMES[id]);

export type DishId =
  | 'baleada'
  | 'catrachas'
  | 'polloTajadas'
  | 'tipico'
  | 'baleadaCasi'
  | 'polloMostaza'
  | 'arrozFrito'
  | 'baleadaTodo'
  | 'polloPoder'
  | 'bandeja';

export interface Dish {
  name: string;
  /** Ingredients in the order they go on the plate. */
  steps: IngredientId[];
  price: number;
  /** Regular dishes unlock on this day. */
  unlockDay?: number;
  /** Signature of a rival (by rival id): yours only once you buy them out. */
  signatureOf?: string;
  /** A knock-off of this signature dish (cheaper, customers can tell). */
  knockoffOf?: DishId;
  /** How customers ask for it. */
  ask: string;
}

export const DISHES: Record<DishId, Dish> = {
  baleada: { name: 'Baleada sencilla', steps: ['tortilla', 'frijoles', 'queso', 'mantequilla'], price: 10, unlockDay: 1, ask: 'Una baleada, porfa' },
  catrachas: { name: 'Catrachas', steps: ['tostada', 'frijoles', 'queso'], price: 8, unlockDay: 3, ask: 'Unas catrachas' },
  polloTajadas: {
    name: 'Pollo con tajadas',
    steps: ['tajadas', 'pollo', 'repollo', 'salsaRoja', 'salsaBlanca', 'encurtido'],
    price: 16,
    unlockDay: 6,
    ask: 'Un pollo con tajadas',
  },
  tipico: {
    name: 'Plato típico',
    steps: ['carne', 'frijoles', 'maduro', 'queso', 'mantequilla', 'tortilla'],
    price: 20,
    unlockDay: 9,
    ask: 'Un plato típico',
  },

  // Knock-offs: what you can make before owning the real thing.
  baleadaCasi: {
    name: 'Baleada con casi todo',
    steps: ['tortilla', 'frijoles', 'queso', 'mantequilla', 'aguacate', 'encurtido'],
    price: 13,
    unlockDay: 4,
    knockoffOf: 'baleadaTodo',
    ask: '',
  },
  polloMostaza: { name: 'Pollo con mostaza (imitación)', steps: ['pollo', 'limon', 'mostaza', 'repollo'], price: 14, unlockDay: 7, knockoffOf: 'polloPoder', ask: '' },
  arrozFrito: { name: 'Arroz frito de la casa', steps: ['arroz', 'verduras', 'soya'], price: 12, unlockDay: 10, knockoffOf: 'bandeja', ask: '' },

  // Signature dishes of the rivals.
  baleadaTodo: {
    name: 'Baleada con todo',
    steps: ['tortilla', 'frijoles', 'queso', 'mantequilla', 'huevo', 'carne', 'aguacate', 'encurtido'],
    price: 22,
    signatureOf: 'tacos',
    ask: '¿Tiene baleada con todo?',
  },
  polloPoder: {
    name: 'Pollo asado con limón y mostaza',
    steps: ['polloAsado', 'limon', 'mostaza', 'tajadas'],
    price: 24,
    signatureOf: 'pollos',
    ask: '¿Tiene pollo asado con limón y mostaza?',
  },
  bandeja: {
    name: 'Bandeja familiar',
    steps: ['arroz', 'chopSuey', 'wantan', 'soya'],
    price: 30,
    signatureOf: 'dogs',
    ask: 'Una bandeja de arroz chino y chop suey',
  },
};

export const SIGNATURES: DishId[] = ['baleadaTodo', 'polloPoder', 'bandeja'];

/** The knock-off you can serve instead of a signature. */
export const knockoffFor = (sig: DishId): DishId | undefined =>
  (Object.keys(DISHES) as DishId[]).find((d) => DISHES[d].knockoffOf === sig);

/** Appliances you can buy (the comal comes with every kitchen). */
export const APPLIANCES: Record<StationKind, { name: string; price: number }> = {
  comal: { name: 'Comal', price: 0 },
  freidora: { name: 'Freidora', price: 600 },
  estufa: { name: 'Estufa', price: 1000 },
};

/** Stations a dish needs (from its cooked ingredients). */
export const dishStations = (dish: DishId): StationKind[] => [
  ...new Set(DISHES[dish].steps.filter(isCooked).map((id) => COOKABLES[id].station)),
];

/** Is the dish on the calendar yet (ignoring appliances)? */
export function dishUnlocked(id: DishId, day: number, owned: (rivalId: string) => boolean): boolean {
  const d = DISHES[id];
  if (d.signatureOf) return owned(d.signatureOf);
  if (d.knockoffOf && owned(DISHES[d.knockoffOf].signatureOf!)) return false; // you have the real one
  return (d.unlockDay ?? Infinity) <= day;
}

/**
 * Dishes you can make: unlocked by `day` (knock-offs too, until you own the
 * real thing), signatures of rivals you've bought out — and only if the
 * kitchen has every appliance the dish needs.
 */
export function cookableDishes(day: number, owned: (rivalId: string) => boolean, appliances: StationKind[]): DishId[] {
  return (Object.keys(DISHES) as DishId[]).filter(
    (id) => dishUnlocked(id, day, owned) && dishStations(id).every((s) => appliances.includes(s)),
  );
}

/** Dishes that unlock on exactly this day (for the morning announcement). */
export const dishesUnlockingOn = (day: number): DishId[] =>
  (Object.keys(DISHES) as DishId[]).filter((id) => DISHES[id].unlockDay === day);

/** Raw items a station's tray offers, given what's on the menu. */
export function stationSupplies(kind: StationKind, dishes: DishId[]): CookId[] {
  const needed = new Set(dishes.flatMap((d) => DISHES[d].steps).filter(isCooked));
  return (Object.keys(COOKABLES) as CookId[]).filter((id) => COOKABLES[id].station === kind && needed.has(id));
}

/** Average price, used by the simulation for chefs and rivals. */
export const AVERAGE_PRICE = 14;
