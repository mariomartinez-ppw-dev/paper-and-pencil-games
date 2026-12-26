import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';

const endpointFade = 160;
const curveStart = 660;
const curveDuration = 1100;
const sproutStart = curveStart + curveDuration + 200;
const end = sproutStart + 400;

function animateConnection(icon, connection) {
  const curve = connection.querySelector('[data-sprouts-icon-curve]');
  const center = connection.querySelector('[data-sprouts-icon-center]');
  const endpoints = icon.querySelectorAll('[data-sprouts-icon-endpoints] circle');
  const animations = [];

  try {
    endpoints.forEach((endpoint, index) => {
      const reveal = index === 0 ? 100 : 360;
      const duration = reveal + endpointFade;
      animations.push(
        endpoint.animate(
          [{ opacity: 0 }, { opacity: 0, offset: reveal / duration }, { opacity: 1 }],
          {
            duration,
          },
        ),
      );
    });
    animations.push(connection.animate([{ opacity: 0 }, { opacity: 0 }], { duration: curveStart }));
    animations.push(
      curve.animate(
        [
          { strokeDasharray: '1', strokeDashoffset: '1' },
          { strokeDasharray: '1', strokeDashoffset: '0' },
        ],
        { delay: curveStart, duration: curveDuration, easing: 'ease-in-out' },
      ),
    );
    const sprout = center.animate(
      [
        { transform: 'scale(0)' },
        { transform: 'scale(0)', offset: sproutStart / end, easing: 'ease-out' },
        { transform: 'scale(1.35)', offset: (sproutStart + 240) / end, easing: 'ease-in-out' },
        { transform: 'scale(1)' },
      ],
      { duration: end },
    );
    animations.forEach((animation) => {
      animation.addEventListener('cancel', () => sprout.cancel(), { once: true });
    });
    animations.push(sprout);
    return animations;
  } catch {
    animations.forEach((animation) => animation.cancel());
    return [];
  }
}

export function mountSproutsMenuIcon(container, reducedMotion, entering) {
  const icon = container.querySelector('.menu-page .game-icon');
  const connection = icon?.querySelector('[data-sprouts-icon-connection]');
  if (!connection) return;

  return bindMenuIconAnimation(icon, reducedMotion, entering, () =>
    animateConnection(icon, connection),
  );
}
