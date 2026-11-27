import { VIEW_W, VIEW_H } from './screen';

export interface PointerHandler {
  down(x: number, y: number): void;
  move(x: number, y: number): void;
  up(x: number, y: number): void;
}

/**
 * Forwards touch/mouse to `target()` (the active scene) in game-pixel
 * coordinates. Listens on `area` (the whole page) so the letterbox bars
 * count too. Only one finger is tracked at a time.
 */
export function listenPointer(
  area: HTMLElement,
  canvas: HTMLCanvasElement,
  target: () => PointerHandler,
  onAnyDown?: () => void,
) {
  let active: number | null = null;

  const pos = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * VIEW_W, ((e.clientY - r.top) / r.height) * VIEW_H];
  };

  area.addEventListener('pointerdown', (e) => {
    if (active !== null) return;
    active = e.pointerId;
    area.setPointerCapture(e.pointerId);
    onAnyDown?.();
    target().down(...pos(e));
  });
  area.addEventListener('pointermove', (e) => {
    if (e.pointerId === active) target().move(...pos(e));
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== active) return;
    active = null;
    target().up(...pos(e));
  };
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', end);
}
