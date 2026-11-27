// Turns string-grid pixel art into a canvas you can drawImage().
// Each character is a pixel; '.' is transparent, anything else is
// looked up in the palette.
export type Palette = Record<string, string>;

export function makeSprite(
  name: string,
  rows: readonly string[],
  palette: Palette,
): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  rows.forEach((row, y) => {
    if (row.length !== w) {
      throw new Error(`Sprite "${name}" row ${y} is ${row.length} wide, expected ${w}`);
    }
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const color = palette[ch];
      if (!color) throw new Error(`Sprite "${name}" uses unknown color "${ch}"`);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  });

  return canvas;
}

/** Flip string-grid art horizontally (e.g. left-facing → right-facing). */
export const mirror = (rows: readonly string[]) => rows.map((r) => [...r].reverse().join(''));
