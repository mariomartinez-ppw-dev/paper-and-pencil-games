const accelerate = 'cubic-bezier(.333, 0, .667, .333)';
const decelerate = 'cubic-bezier(.333, .667, .667, 1)';

export function fallKeyframes(height, fallDuration, bounceDuration) {
  const firstBounce = Math.sqrt(0.1);
  const secondBounce = Math.sqrt(0.01);
  const firstHalf = (bounceDuration * firstBounce) / (2 * (firstBounce + secondBounce));
  const secondHalf = bounceDuration / 2 - firstHalf;
  const duration = fallDuration + bounceDuration;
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
      frame(height * 0.9, fallDuration + firstHalf, accelerate),
      frame(height, fallDuration + 2 * firstHalf, decelerate),
      frame(height * 0.99, duration - secondHalf, accelerate),
      frame(height, duration, 'linear'),
    ],
  };
}
