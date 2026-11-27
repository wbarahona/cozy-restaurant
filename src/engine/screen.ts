// Fixed low-res "virtual screen" (portrait), scaled up by whole numbers
// so pixel art stays crisp on any phone. An HTML layer sits on top of the
// canvas for buttons/text; it gets `--px` (CSS px per game pixel) so UI can
// be sized and placed in game pixels.
export const VIEW_W = 180;
export const VIEW_H = 320;

export function createScreen(parent: HTMLElement) {
  const stage = document.createElement('div');
  stage.className = 'stage';

  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;

  const ui = document.createElement('div');
  ui.className = 'ui';

  stage.append(canvas, ui);
  parent.appendChild(stage);

  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const fit = () => {
    // Scale in *device* pixels so each game pixel maps to an exact block.
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.max(
      1,
      Math.floor(
        Math.min(
          (parent.clientWidth * dpr) / VIEW_W,
          (parent.clientHeight * dpr) / VIEW_H,
        ),
      ),
    );
    const px = scale / dpr;
    stage.style.width = `${VIEW_W * px}px`;
    stage.style.height = `${VIEW_H * px}px`;
    stage.style.setProperty('--px', `${px}px`);
  };

  window.addEventListener('resize', fit);
  fit();

  return { canvas, ctx, ui };
}
