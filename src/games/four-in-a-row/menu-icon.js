import { renderGameIcon } from '../../game/game-picker.js';
import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';
import { gameIds } from '../registry.js';
import { fallKeyframes } from './motion.js';

export function renderFourInARowMenuIcon() {
  return renderGameIcon(
    gameIds.fourInARow,
    '',
    '<path data-four-icon-line d="M5.3 18.2H18.7" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" opacity="0"/>',
  );
}

export function mountFourInARowMenuIcon(container, reducedMotion, entering) {
  const mark = container.querySelector('[data-four-icon-mark]');
  const line = container.querySelector('[data-four-icon-line]');
  if (!mark || !line) return;

  return bindMenuIconAnimation(mark.ownerSVGElement, reducedMotion, entering, () => {
    const dropDelay = 500;
    const { frames, duration } = fallKeyframes(14.2, 450);
    return [
      mark.animate(frames, { delay: dropDelay, duration, fill: 'forwards' }),
      line.animate(
        [
          { opacity: 1, strokeDashoffset: 1 },
          { opacity: 1, strokeDashoffset: 0 },
        ],
        { delay: dropDelay + duration, duration: 500, fill: 'forwards' },
      ),
      line.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: 2650,
        duration: 400,
        fill: 'forwards',
      }),
      mark.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: 2650,
        duration: 400,
        fill: 'forwards',
      }),
      mark.animate(
        [
          { opacity: 0, transform: 'translateY(0)' },
          { opacity: 1, transform: 'translateY(0)', offset: 400 / 550 },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { delay: 3050, duration: 550, fill: 'forwards' },
      ),
    ];
  });
}
