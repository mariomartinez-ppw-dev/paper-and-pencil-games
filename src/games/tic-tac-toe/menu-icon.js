import { palette } from '../../constants.js';
import { renderGameIcon } from '../../game/game-picker.js';
import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';
import { gameIds } from '../registry.js';

// Match the original icon's X and O so the new marks look like part of the same drawing.
const cross = ['M3.4 3.4l3.4 3.3', 'M6.8 3.3L3.4 6.7'];
const ring = 'M18.1 18.2c2.4-2.4 5 2.1 1.5 3-1.5.4-2.7-1.8-1.5-3Z';
const strokes = [
  { path: cross[0], transform: 'translate(0 14.3)', delay: 500, duration: 250 },
  { path: cross[1], transform: 'translate(0 14.3)', delay: 750, duration: 250 },
  { path: ring, transform: 'translate(0 -14.3)', delay: 1300, duration: 500 },
  { path: cross[0], transform: 'translate(0 7.5)', delay: 2100, duration: 250 },
  { path: cross[1], transform: 'translate(0 7.5)', delay: 2350, duration: 250 },
  { path: 'M5.1 3.3Q5.35 11.8 5.1 21.1', delay: 2800, duration: 500 },
];

export function renderTicTacToeMenuIcon() {
  const marks = strokes
    .map(({ path, transform }) => {
      const style = transform
        ? `transform="${transform}"`
        : `stroke="${palette[7]}" stroke-width=".68"`;
      return `<g opacity="0" stroke-dasharray="1" ${style}><path d="${path}" pathLength="1"/></g>`;
    })
    .join('');
  return renderGameIcon(gameIds.ticTacToe, '', `<g data-ttt-menu-animation>${marks}</g>`);
}

export function mountTicTacToeMenuIcon(container, reducedMotion, entering) {
  const drawing = container.querySelector('[data-ttt-menu-animation]');
  if (!drawing) return;

  return bindMenuIconAnimation(drawing.ownerSVGElement, reducedMotion, entering, () => [
    ...Array.from(drawing.children, (element, index) => {
      const { delay, duration } = strokes[index];
      return element.animate(
        [
          { opacity: 1, strokeDashoffset: '1' },
          { opacity: 1, strokeDashoffset: '0' },
        ],
        { delay, duration, fill: 'forwards' },
      );
    }),
    drawing.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: 4300,
      duration: 400,
      fill: 'forwards',
    }),
  ]);
}
