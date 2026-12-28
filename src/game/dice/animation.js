export const rollDuration = 700;

const poses = [
  { offset: 2, y: 0, angle: -9 },
  { offset: 4, y: -7, angle: 13 },
  { offset: 1, y: -13, angle: -19 },
  { offset: 5, y: -9, angle: 16 },
  { offset: 3, y: -4, angle: -10 },
  { offset: 2, y: -1, angle: 6 },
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

  function draw(value, y, angle) {
    faces.forEach((face, index) => {
      face.hidden = index + 1 !== value;
    });
    container.style.transform = `translateY(${y}px) rotate(${angle}deg)`;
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
      const { offset, y, angle } = poses[index];
      draw(((result - 1 + offset) % 6) + 1, y, angle);
    }
    frame = requestAnimationFrame(advance);
  }

  advance(start);
  return { finish, cancel };
}
