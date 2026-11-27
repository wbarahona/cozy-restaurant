// Things that make the street feel alive: lamps, drains, cars, pedestrians.
// Everything here is in street-world pixels (the scene scrolls it).
import { C, disc, pill, rect } from '../kitchen/draw';
import { SHIRTS, SKIN_TONES, HAIR_COLORS, BOTTOMS } from '../entities/peopleArt';
import { glow } from '../game/lighting';

type Ctx = CanvasRenderingContext2D;

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Road layout, from the scene: where the pavements and lanes are. */
export interface RoadGeo {
  roadY: number;
  roadH: number;
  width: number; // street-world width
}

const WALK = 6; // pavement depth

// ---------- Static: lamps and drains ----------

/** Lamps stand on lot boundaries (every other one), never in front of a door. */
export function lampXs(width: number): number[] {
  const xs: number[] = [];
  for (let x = 60; x < width; x += 96) xs.push(x);
  return xs;
}

/** Round manholes on the centre line and grates along both kerbs. */
export function drawDrains(ctx: Ctx, g: RoadGeo) {
  const mid = g.roadY + g.roadH / 2;
  for (let x = 60; x < g.width; x += 120) {
    disc(ctx, x, mid, 4, C.outline);
    disc(ctx, x, mid, 3, '#5d6166');
    rect(ctx, x - 2, mid - 1, 5, 1, C.outline);
    rect(ctx, x - 2, mid + 1, 5, 1, C.outline);
  }
  for (let x = 20; x < g.width; x += 96) {
    for (const y of [g.roadY + WALK + 1, g.roadY + g.roadH - WALK - 3]) {
      rect(ctx, x, y, 7, 2, C.outline);
      for (let i = 1; i < 7; i += 2) rect(ctx, x + i, y, 1, 2, '#5d6166');
    }
  }
}

/** Street lamps on both pavements (poles rise "up" in the 3/4 view). */
export function drawLamps(ctx: Ctx, g: RoadGeo, on: boolean) {
  for (const x of lampXs(g.width)) {
    for (const baseY of [g.roadY + 4, g.roadY + g.roadH - 2]) {
      rect(ctx, x, baseY - 14, 1, 14, C.outline);
      rect(ctx, x - 1, baseY, 3, 1, C.outline);
      pill(ctx, x - 2, baseY - 17, 5, 4, on ? '#ffe9a8' : '#c9c2b5');
    }
  }
}

export function drawLampGlow(ctx: Ctx, g: RoadGeo, power: number) {
  for (const x of lampXs(g.width)) {
    for (const baseY of [g.roadY + 4, g.roadY + g.roadH - 2]) {
      glow(ctx, x, baseY - 15, 5, power * 1.6, '#fff1c2');
      glow(ctx, x, baseY - 2, 12, power);
    }
  }
}

// ---------- Cars ----------

const CAR_COLORS = ['#d9534f', '#4a90d9', '#f4d03f', '#5cb85c', '#f5f0e6', '#3c4a63', '#e67ea8', '#8d969b'];
const CAR_W = 24;

interface Car {
  x: number;
  dir: 1 | -1; // -1 = top lane, driving left; 1 = bottom lane, driving right
  speed: number;
  color: string;
}

function drawCar(ctx: Ctx, car: Car, y: number, lightsOn: boolean) {
  const x = Math.round(car.x);
  // Body seen from above with its near (south) side showing, wheels underneath.
  rect(ctx, x + 3, y + 9, 4, 3, C.outline);
  rect(ctx, x + CAR_W - 7, y + 9, 4, 3, C.outline);
  pill(ctx, x, y, CAR_W, 11, car.color);
  rect(ctx, x + 1, y + 8, CAR_W - 2, 2, 'rgba(0,0,0,0.25)'); // side panel shade
  // Cabin with windscreen toward the front.
  const front = car.dir === 1 ? x + CAR_W - 1 : x;
  pill(ctx, x + 6, y + 1, CAR_W - 12, 7, C.outline);
  rect(ctx, x + 7, y + 2, CAR_W - 14, 5, car.color);
  rect(ctx, car.dir === 1 ? x + CAR_W - 9 : x + 7, y + 2, 2, 5, '#9fd3e6');
  rect(ctx, car.dir === 1 ? x + 7 : x + CAR_W - 9, y + 2, 1, 5, '#9fd3e6');
  // Head and tail lights.
  const head = lightsOn ? '#fff3b0' : '#d6d2c8';
  rect(ctx, front, y + 2, 1, 2, head);
  rect(ctx, front, y + 6, 1, 2, head);
  const back = car.dir === 1 ? x : x + CAR_W - 1;
  rect(ctx, back, y + 2, 1, 2, C.alarmRed);
  rect(ctx, back, y + 6, 1, 2, C.alarmRed);
}

// ---------- Pedestrians ----------

interface Walker {
  x: number;
  y: number; // feet, street-world
  dir: 1 | -1;
  speed: number;
  skin: string;
  hair: string;
  shirt: string;
  legs: string;
  /** Door x they're heading for, and whether that door is up (north) or down (south). */
  doorX: number | null;
  inside: number; // >0 while stepping in through the door
  side: 'north' | 'south';
}

function drawPedestrian(ctx: Ctx, p: Walker, t: number) {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const step = Math.floor(t * 8 + p.x) % 2;
  rect(ctx, x - 1, y - 8, 4, 9, C.outline);
  rect(ctx, x, y - 7, 2, 1, p.hair);
  rect(ctx, x, y - 6, 2, 2, p.skin);
  rect(ctx, x, y - 4, 2, 2, p.shirt);
  rect(ctx, x, y - 2, 1, 2 - step, p.legs);
  rect(ctx, x + 1, y - 2, 1, 1 + step, p.legs);
}

// ---------- The simulation ----------

export class StreetLife {
  private readonly g: RoadGeo;
  private cars: Car[] = [];
  private people: Walker[] = [];
  private nextCar = 1;
  private nextPerson = 0.5;
  private time = 0;
  /** Door x positions on each side (street-facing dining halls). */
  doors: { north: number[]; south: number[] } = { north: [], south: [] };

  constructor(g: RoadGeo) {
    this.g = g;
    // Start with a few people already out and about.
    for (let i = 0; i < 6; i++) this.spawnPerson(between(0, g.width));
  }

  private laneY(dir: 1 | -1) {
    const mid = this.g.roadY + this.g.roadH / 2;
    return dir === -1 ? mid - 13 : mid + 2;
  }

  private spawnPerson(x?: number) {
    const side = Math.random() < 0.5 ? 'north' : 'south';
    const dir = Math.random() < 0.5 ? 1 : -1;
    const y = side === 'north' ? this.g.roadY + 5 : this.g.roadY + this.g.roadH - 1;
    const doors = this.doors[side];
    this.people.push({
      x: x ?? (dir === 1 ? -6 : this.g.width + 6),
      y,
      dir,
      speed: between(7, 12),
      skin: pick(SKIN_TONES)[0],
      hair: pick(HAIR_COLORS),
      shirt: pick(SHIRTS),
      legs: pick(BOTTOMS),
      doorX: doors.length && Math.random() < 0.35 ? pick(doors) : null,
      inside: 0,
      side,
    });
  }

  update(dt: number) {
    this.time += dt;

    this.nextCar -= dt;
    if (this.nextCar <= 0 && this.cars.length < 5) {
      this.nextCar = between(2, 6);
      const dir = Math.random() < 0.5 ? 1 : -1;
      this.cars.push({ x: dir === 1 ? -CAR_W - 4 : this.g.width + 4, dir, speed: between(32, 52), color: pick(CAR_COLORS) });
    }
    for (const c of this.cars) c.x += c.dir * c.speed * dt;
    this.cars = this.cars.filter((c) => c.x > -CAR_W - 10 && c.x < this.g.width + 10);

    this.nextPerson -= dt;
    if (this.nextPerson <= 0 && this.people.length < 14) {
      this.nextPerson = between(1, 3);
      this.spawnPerson();
    }
    for (const p of this.people) {
      if (p.inside > 0) {
        // Stepping in through the door, then gone.
        p.inside += dt;
        p.y += (p.side === 'north' ? -1 : 1) * 10 * dt;
        continue;
      }
      if (p.doorX !== null) {
        const towards = Math.sign(p.doorX - p.x) as 1 | -1;
        if (Math.abs(p.doorX - p.x) < 1) {
          p.inside = 0.01;
          continue;
        }
        p.dir = towards || p.dir;
      }
      p.x += p.dir * p.speed * dt;
    }
    this.people = this.people.filter((p) => p.inside < 0.7 && p.x > -10 && p.x < this.g.width + 10);
  }

  /** Pedestrians on both pavements. */
  drawPeople(ctx: Ctx) {
    for (const p of [...this.people].sort((a, b) => a.y - b.y)) {
      if (p.inside > 0) ctx.globalAlpha = Math.max(0, 1 - p.inside / 0.7);
      drawPedestrian(ctx, p, this.time);
      ctx.globalAlpha = 1;
    }
  }

  drawCars(ctx: Ctx, lightsOn: boolean) {
    for (const c of this.cars) drawCar(ctx, c, this.laneY(c.dir), lightsOn);
  }

  /** Headlight beams (drawn after the night wash so they shine). */
  drawCarLights(ctx: Ctx, power: number) {
    for (const c of this.cars) {
      const front = c.dir === 1 ? c.x + CAR_W + 5 : c.x - 6;
      glow(ctx, front, this.laneY(c.dir) + 5, 7, power, '#fff3b0');
      // A small red shine from the taillights.
      const back = c.dir === 1 ? c.x - 1 : c.x + CAR_W + 1;
      glow(ctx, back, this.laneY(c.dir) + 5, 3, power * 1.4, '#ff5a4a');
    }
  }
}
