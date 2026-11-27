// Fixed-timestep loop: game logic always ticks at 60Hz,
// rendering happens once per animation frame.
const STEP = 1 / 60;

export function startLoop(update: (dt: number) => void, render: () => void) {
  let last = performance.now();
  let acc = 0;

  const frame = (now: number) => {
    // Clamp so a backgrounded tab doesn't fast-forward the game.
    acc += Math.min((now - last) / 1000, 0.25);
    last = now;

    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
    render();
    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}
