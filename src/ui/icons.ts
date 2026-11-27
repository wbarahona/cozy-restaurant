// Pixel-art icons for the HTML overlay (rendered once to images, shown crisp).
import { makeSprite } from '../gfx/pixelart';
import { makeChefFrames } from '../entities/chefSprites';
import { gp } from './ui';
import { drawDish } from '../kitchen/food';
import type { DishId } from '../kitchen/menu';

const STAR = [
  '...o...',
  '..oyo..',
  'oooyooo',
  'oyyyyyo',
  '.oyyyo.',
  '.oyoyo.',
  '.oo.oo.',
];

let starUrl: string | null = null;
let chefUrl: string | null = null;

/** An <img> of a canvas, sized in game pixels so it scales like the rest of the game. */
function pixelImg(url: string, w: number, h: number, className: string): HTMLImageElement {
  const img = document.createElement('img');
  img.src = url;
  img.alt = '';
  img.className = `pixel-icon ${className}`;
  img.style.width = gp(w);
  img.style.height = gp(h);
  return img;
}

/** A row of `count` gold pixel stars. */
export function starIcons(count: number): HTMLSpanElement {
  starUrl ??= makeSprite('star', STAR, { o: '#3b2a20', y: '#f4c542' }).toDataURL();
  const span = document.createElement('span');
  span.className = 'pixel-stars';
  for (let i = 0; i < count; i++) span.append(pixelImg(starUrl, 7, 7, 'star'));
  return span;
}

/** The chef sprite, standing and facing you. */
export function chefIcon(): HTMLImageElement {
  chefUrl ??= makeChefFrames().down[0].toDataURL();
  return pixelImg(chefUrl, 16, 16, 'chef');
}

const ratingCache = new Map<string, string>();

/**
 * Five pixel stars filled to `value` (0–5), the last one partly filled for
 * decimals: 4.3 = four gold stars and 30% of the fifth.
 */
export function ratingStars(value: number): HTMLImageElement {
  const key = value.toFixed(1);
  let url = ratingCache.get(key);
  if (!url) {
    const W = 7;
    const GAP = 1;
    const canvas = document.createElement('canvas');
    canvas.width = 5 * W + 4 * GAP;
    canvas.height = 7;
    const ctx = canvas.getContext('2d')!;
    for (let s = 0; s < 5; s++) {
      const ox = s * (W + GAP);
      // How much of this star is earned: 1 = full, 0.3 = left 30%, 0 = empty.
      const fill = Math.max(0, Math.min(1, value - s));
      STAR.forEach((row, y) => {
        for (let x = 0; x < W; x++) {
          const ch = row[x];
          if (ch === '.') continue;
          const gold = x < fill * W;
          ctx.fillStyle = ch === 'o' ? '#3b2a20' : gold ? '#f4c542' : '#d6d2c8';
          ctx.fillRect(ox + x, y, 1, 1);
        }
      });
    }
    url = canvas.toDataURL();
    ratingCache.set(key, url);
  }
  return pixelImg(url, 5 * 7 + 4, 7, 'rating');
}

const BURST = [
  '..r.r..',
  'r.rrr.r',
  '.rrrrr.',
  'rrr.rrr',
  '.rrrrr.',
  'r.rrr.r',
  '..r.r..',
];
let burstUrl: string | null = null;

/** "chompr" logo: a little red pixel burst and the name in lowercase red. */
export function chomprLogo(): HTMLSpanElement {
  burstUrl ??= makeSprite('chompr burst', BURST, { r: '#d32323' }).toDataURL();
  const logo = document.createElement('span');
  logo.className = 'chompr-logo';
  const word = document.createElement('span');
  word.className = 'chompr-word';
  word.textContent = 'chompr';
  logo.append(pixelImg(burstUrl, 7, 7, 'burst'), word);
  return logo;
}

const dishCache = new Map<string, string>();

/** A dish's pixel icon as an image (for HTML panels). */
export function dishIcon(dish: DishId): HTMLImageElement {
  let url = dishCache.get(dish);
  if (!url) {
    const c = document.createElement('canvas');
    c.width = 20;
    c.height = 14;
    drawDish(c.getContext('2d')!, dish, 10, 7);
    url = c.toDataURL();
    dishCache.set(dish, url);
  }
  return pixelImg(url, 20, 14, 'dish');
}
