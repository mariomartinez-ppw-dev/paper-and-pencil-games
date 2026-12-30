export const pencilStrokeAttributes = 'stroke-linecap="round" stroke-linejoin="round"';

export function animateStroke(
  path,
  duration,
  sound,
  { reducedMotion = false, reverse = false, onFinish } = {},
) {
  let length = reducedMotion ? 0 : path?.getTotalLength();
  if (!length || !path.animate) {
    sound?.();
    onFinish?.();
    return;
  }

  const { strokeWidth, vectorEffect } = getComputedStyle(path);
  if (vectorEffect === 'non-scaling-stroke') {
    // These paths are uniformly scaled. Their dashes use viewport units.
    const { a, b } = path.getScreenCTM();
    length *= Math.hypot(a, b);
  }

  const margin = Math.max(1, 2 * parseFloat(strokeWidth));
  const dash = length + margin;
  const dasharray = `${dash}px ${dash}px`;
  // Place the unused dash beyond the far end, including its round cap.
  const start = reverse ? -length : dash;
  const end = reverse ? 0 : margin;
  path.style.strokeDasharray = dasharray;
  path.style.strokeDashoffset = `${start}px`;
  const animation = path.animate(
    [
      { visibility: 'hidden', strokeDashoffset: `${start}px` },
      { visibility: 'visible', strokeDashoffset: `${end}px` },
    ],
    { duration, fill: 'both' },
  );

  function cancel() {
    animation.onfinish = null;
    animation.cancel();
    path.style.removeProperty('stroke-dasharray');
    path.style.removeProperty('stroke-dashoffset');
  }

  function finish() {
    cancel();
    onFinish?.();
  }

  animation.onfinish = finish;
  sound?.();
  return { cancel, finish };
}

export function animateStrokeSequence(strokes, { reducedMotion = false, onFinish } = {}) {
  let index = 0;
  let activeStroke;
  let timer;
  let endsAt;
  let canceled = false;
  let resolveFinished;
  const finished = new Promise((resolve) => {
    resolveFinished = resolve;
  });

  function revealStrokes() {
    strokes.forEach(({ path }) => path?.style.removeProperty('visibility'));
  }

  if (!reducedMotion) {
    strokes.forEach(({ path }) => path?.style.setProperty('visibility', 'hidden'));
  }

  function advance() {
    const stroke = strokes[index++];
    if (!stroke) {
      resolveFinished();
      onFinish?.();
      return;
    }

    const { path, duration, sound } = stroke;
    endsAt = performance.now() + duration;
    if (!path || reducedMotion) {
      activeStroke = undefined;
      sound?.();
      timer = setTimeout(advance, duration);
      return;
    }

    activeStroke = animateStroke(path, duration, sound, {
      onFinish() {
        queueMicrotask(() => {
          if (!canceled && !reducedMotion) advance();
        });
      },
    });
    path.style.removeProperty('visibility');
  }

  function cancel() {
    canceled = true;
    clearTimeout(timer);
    activeStroke?.cancel();
    revealStrokes();
    resolveFinished();
  }

  function reduceMotion() {
    if (canceled || reducedMotion) return;
    reducedMotion = true;
    clearTimeout(timer);
    activeStroke?.cancel();
    revealStrokes();
    timer = setTimeout(advance, Math.max(0, endsAt - performance.now()));
  }

  advance();
  return { cancel, reduceMotion, finished };
}
