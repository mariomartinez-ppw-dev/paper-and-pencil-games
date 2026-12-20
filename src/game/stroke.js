export const pencilStrokeAttributes =
  'stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';

export function animateStroke(
  path,
  duration,
  sound,
  { reducedMotion = false, reverse = false, onFinish } = {},
) {
  const length = reducedMotion
    ? 0
    : Number(path?.getAttribute('pathLength')) || path?.getTotalLength();
  if (!length || !path.animate) {
    sound?.();
    onFinish?.();
    return;
  }

  const dash = String(length + 1);
  const animation = path.animate(
    [
      { strokeDasharray: dash, strokeDashoffset: reverse ? `-${dash}` : dash },
      { strokeDasharray: dash, strokeDashoffset: '0' },
    ],
    { duration, fill: 'both' },
  );

  function cancel() {
    animation.onfinish = null;
    animation.cancel();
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

  function revealStrokes() {
    strokes.forEach(({ path }) => path?.style.removeProperty('visibility'));
  }

  if (!reducedMotion) {
    strokes.forEach(({ path }) => path?.style.setProperty('visibility', 'hidden'));
  }

  function advance() {
    const stroke = strokes[index++];
    if (!stroke) {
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

    path.style.removeProperty('visibility');
    activeStroke = animateStroke(path, duration, sound, {
      onFinish() {
        queueMicrotask(() => {
          if (!canceled && !reducedMotion) advance();
        });
      },
    });
  }

  function cancel() {
    canceled = true;
    clearTimeout(timer);
    activeStroke?.cancel();
    revealStrokes();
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
  return { cancel, reduceMotion };
}
