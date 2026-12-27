const accelerate = 'cubic-bezier(.333, 0, .667, .333)';
const decelerate = 'cubic-bezier(.333, .667, .667, 1)';

export function fallKeyframes(height, fallDuration) {
  const bounceRatio = 0.1;
  const bounceHalfDuration = fallDuration * Math.sqrt(bounceRatio);
  const duration = fallDuration + 2 * bounceHalfDuration;
  const frame = (y, time, easing) => ({
    transform: `translateY(${y}px)`,
    offset: time / duration,
    easing,
  });

  return {
    duration,
    frames: [
      frame(0, 0, accelerate),
      frame(height, fallDuration, decelerate),
      frame(height * (1 - bounceRatio), fallDuration + bounceHalfDuration, accelerate),
      frame(height, duration, 'linear'),
    ],
  };
}
