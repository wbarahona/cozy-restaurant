// Save and load progress in the browser (localStorage on your phone).
// Saved: money, day/time, owned lots, chefs, rivals, stats.
// Not saved: things mid-action (pans on the stove, customers in seats).
import type { Street } from '../street/model';
import { PLAYER, RIVALS, type BlockKind } from '../street/layout';
import type { Wallet } from '../kitchen/economy';
import { OPEN, type Clock } from './clock';
import type { DayStats } from './stats';
import type { Game, Chef } from '../sim/game';
import type { Ledger, Tier } from '../sim/business';

const KEY = 'cozy-restaurant/save';
const VERSION = 1;

export interface GameState {
  street: Street;
  purse: Wallet;
  clock: Clock;
  stats: DayStats;
  game: Game;
}

interface SaveData {
  v: number;
  money: number;
  day: number;
  minutes: number;
  lots: { col: number; row: number; owner: string | null; kind: BlockKind | null }[];
  origin: Street['origin'];
  stats: Record<string, number>;
  lifetime: Record<string, number>;
  chefs: Chef[];
  nextChefId: number;
  rivals: { id: string; chefs: Tier[]; today: Ledger; sulkingUntilDay: number }[];
  branchToday: { north: Ledger; south: Ledger };
  name?: string;
  appliances?: Record<string, string[]>;
}

const plain = (o: object) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'number'));

/**
 * Snapshot the game. `nextMorning` saves it as the start of the next day
 * (used at closing time, so reloading during the summary doesn't pay wages twice).
 */
function collect(s: GameState, nextMorning = false): SaveData {
  const empty: Ledger = { customers: 0, earned: 0 };
  return {
    v: VERSION,
    money: s.purse.money,
    day: nextMorning ? s.clock.day + 1 : s.clock.day,
    minutes: nextMorning ? OPEN : s.clock.minutes,
    lots: s.street.lots.map((l) => ({ col: l.col, row: l.row, owner: l.owner?.id ?? null, kind: l.kind })),
    origin: { ...s.street.origin },
    stats: nextMorning ? {} : plain(s.stats),
    lifetime: plain(s.game.lifetime),
    chefs: s.game.chefs.map((c) => ({ ...c })),
    nextChefId: s.game.nextId,
    rivals: s.game.rivals.map((r) => ({
      id: r.id,
      chefs: [...r.chefs],
      today: nextMorning ? empty : { ...r.sim.today },
      sulkingUntilDay: r.sulkingUntilDay,
    })),
    name: s.game.restaurantName,
    appliances: { north: [...s.game.appliances.north], south: [...s.game.appliances.south] },
    branchToday: nextMorning
      ? { north: empty, south: empty }
      : { north: { ...s.game.branchSims.north.today }, south: { ...s.game.branchSims.south.today } },
  };
}

/** Set while resetting, so the reload doesn't save the old game straight back. */
let resetting = false;

export function save(s: GameState, nextMorning = false) {
  if (resetting) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(collect(s, nextMorning)));
  } catch {
    // Storage full or blocked (private mode): the game still plays, just without saving.
  }
}

/** Load a save into the (freshly created) game. Returns false if there's nothing to load. */
export function load(s: GameState): boolean {
  let data: SaveData;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    data = JSON.parse(raw);
  } catch {
    return false;
  }
  if (data.v !== VERSION) return false;

  s.purse.money = data.money;
  s.clock.day = data.day;
  s.clock.minutes = data.minutes;

  const owners = [PLAYER, ...RIVALS];
  for (const saved of data.lots) {
    const lot = s.street.lot(saved.col, saved.row);
    if (!lot) continue;
    lot.owner = owners.find((o) => o.id === saved.owner) ?? null;
    lot.kind = saved.kind;
  }
  Object.assign(s.street.origin, data.origin);

  Object.assign(s.stats, data.stats);
  Object.assign(s.game.lifetime, data.lifetime);

  s.game.chefs.splice(0, s.game.chefs.length, ...data.chefs);
  s.game.nextId = data.nextChefId;

  // Rivals that were bought out are gone; the rest keep their crew and day.
  for (const r of [...s.game.rivals]) {
    const saved = data.rivals.find((x) => x.id === r.id);
    if (!saved) {
      s.game.rivals.splice(s.game.rivals.indexOf(r), 1);
      continue;
    }
    r.chefs = saved.chefs;
    r.sim.today = { ...saved.today };
    r.sulkingUntilDay = saved.sulkingUntilDay;
  }
  if (data.name) s.game.restaurantName = data.name;
  if (data.appliances) Object.assign(s.game.appliances, data.appliances);
  s.game.branchSims.north.today = { ...data.branchToday.north };
  s.game.branchSims.south.today = { ...data.branchToday.south };
  return true;
}

/** Erase the save and start over. */
export function resetGame() {
  resetting = true;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to erase
  }
  location.reload();
}
