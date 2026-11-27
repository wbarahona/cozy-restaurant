// Fixed low-res "virtual screen" (portrait), scaled up by whole numbers
// so pixel art stays crisp on any phone.
export const VIEW_W = 180;
export const VIEW_H = 320;

export function createScreen(parent: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  parent.appendChild(canvas);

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
    canvas.style.width = `${(VIEW_W * scale) / dpr}px`;
    canvas.style.height = `${(VIEW_H * scale) / dpr}px`;
  };

  window.addEventListener('resize', fit);
  fit();

  return { canvas, ctx };
}
