export function animateStroke(
  path,
  duration,
  sound,
  { reducedMotion = false, reverse = false, onFinish } = {},
) {
  const length = reducedMotion ? 0 : path?.getTotalLength();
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
