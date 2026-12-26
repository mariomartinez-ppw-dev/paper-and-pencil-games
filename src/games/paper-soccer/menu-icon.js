import { paperSoccerBall, renderIconSvg } from '../../game/game-picker.js';
import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';

export function renderPaperSoccerMenuIcon() {
  return renderIconSvg(`
    <g data-soccer-menu-ball>${paperSoccerBall}</g>
  `);
}

const motionDuration = 2225;
const rise = 'cubic-bezier(.25, .5, .5, 1)';
const fall = 'cubic-bezier(.5, 0, .75, .5)';
const ballRadius = 26;

function bounceKeyframes(icon) {
  const unitsPerPixel = icon.viewBox.baseVal.width / icon.getBoundingClientRect().width;

  function pose(time, { lift = 0, squash = 1, angle = 0, easing = 'ease-in-out' } = {}) {
    const x = ((angle * 6) / 14) * unitsPerPixel;
    const y = (ballRadius * (1 - squash) - lift) * unitsPerPixel;
    return {
      offset: time / motionDuration,
      transform: `translate(${x}px, ${y}px) rotate(${angle}deg) scaleY(${squash})`,
      easing,
    };
  }

  return [
    pose(0, { lift: 22, easing: fall }),
    pose(325, { squash: 0.96, easing: rise }),
    pose(475, { lift: 8, easing: fall }),
    pose(625, { easing: rise }),
    pose(725, { lift: 2, easing: fall }),
    pose(825),
    pose(1175, { angle: 14 }),
    pose(1565, { angle: -7 }),
    pose(1905, { angle: 3 }),
    pose(motionDuration),
  ];
}

export function mountPaperSoccerMenuIcon(container, reducedMotion, entering) {
  const ball = container.querySelector('[data-soccer-menu-ball]');
  if (!ball) return;

  const icon = ball.ownerSVGElement;
  return bindMenuIconAnimation(icon, reducedMotion, entering, () => [
    ball.animate(bounceKeyframes(icon), { duration: motionDuration, fill: 'forwards' }),
  ]);
}
