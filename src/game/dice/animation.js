export const rollDuration = 640;

const poses = [
  { offset: 2, x: -20, angle: -70 },
  { offset: 4, x: -13, angle: -45 },
  { offset: 1, x: -7, angle: -24 },
  { offset: 5, x: -2, angle: -11 },
];

export function animateDie(container, result, onFinish) {
  const faces = [...container.querySelectorAll('[data-die-frame]')];
  const start = performance.now();
  let frame;
  let shown = -1;
  let stopped = false;

  function cancel() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
  }

  function draw(value, x, angle) {
    faces.forEach((face, index) => {
      face.hidden = index + 1 !== value;
    });
    container.style.transform = `translateX(${x}px) rotate(${angle}deg)`;
  }

  function finish() {
    if (stopped) return;
    cancel();
    draw(result, 0, -6);
    onFinish?.();
  }

  function advance(now) {
    if (now - start >= rollDuration) {
      finish();
      return;
    }
    const index = Math.max(0, Math.floor(((now - start) / rollDuration) * poses.length));
    if (index !== shown) {
      shown = index;
      const { offset, x, angle } = poses[index];
      draw(((result - 1 + offset) % 6) + 1, x, angle);
    }
    frame = requestAnimationFrame(advance);
  }

  advance(start);
  return { finish, cancel };
}
