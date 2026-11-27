import { VIEW_W, VIEW_H } from './screen';

/**
 * Calls `onPoint` with game-pixel coordinates when the player touches or
 * clicks, and keeps calling it while the finger drags. Listens on `area`
 * (the whole page) so taps on the letterbox bars still count.
 */
export function listenPointer(
  area: HTMLElement,
  canvas: HTMLCanvasElement,
  onPoint: (x: number, y: number) => void,
) {
  let down = false;

  const emit = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    onPoint(((e.clientX - r.left) / r.width) * VIEW_W, ((e.clientY - r.top) / r.height) * VIEW_H);
  };

  area.addEventListener('pointerdown', (e) => {
    down = true;
    area.setPointerCapture(e.pointerId);
    emit(e);
  });
  area.addEventListener('pointermove', (e) => {
    if (down) emit(e);
  });
  const up = () => (down = false);
  area.addEventListener('pointerup', up);
  area.addEventListener('pointercancel', up);
}
