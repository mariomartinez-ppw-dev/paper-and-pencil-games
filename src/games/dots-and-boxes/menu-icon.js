import { renderGameIcon } from '../../game/game-picker.js';
import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';
import { displayPlayerInitials } from '../../i18n.js';
import { escapeHtml } from '../../utils.js';
import { gameIds } from '../registry.js';

const defaultPlayer = { autoPlayer: 1 };
const markStrokes = {
  P: { stem: 'M8.6 15.2q-.1-3.2 0-6.2', bowl: 'M8.6 9q4-.7 3.8 1.6-.2 1.7-3.8 1.7' },
  J: { stem: 'M11.7 9q.2 3.7-.2 5.2-.9 2.3-3.3.3', bowl: 'M9.8 9q1.8-.2 3.5 0' },
};
const numerals = {
  1: 'M14.2 10.4l1.7-1.4q-.1 2.9 0 6.2',
  2: 'M13.8 10.2q1.6-2 3.1-.7 1.3 1.2-.7 3l-2.4 2.7q1.9-.2 3.4 0',
};
const stroke = (path, attributes = '') => `<path d="${path}" pathLength="1"${attributes}/>`;

function markStroke(path) {
  return `<g opacity="0" stroke-dasharray="1">${stroke(path, ' stroke-width="1.05"')}</g>`;
}

function renderPlayerMark(player, initials) {
  if (player.autoPlayer === 1 || player.autoPlayer === 2) {
    const [letter, number] = initials;
    const { stem, bowl } = markStrokes[letter];
    return [stem, bowl, numerals[number]].map(markStroke).join('');
  }

  return `<defs><clipPath id="dots-menu-player-mark">
    <rect data-dots-menu-mark-reveal x="6.5" y="7.2" width="0" height="9.6"/>
  </clipPath></defs>
  <g clip-path="url(#dots-menu-player-mark)">
    <text data-dots-menu-player-mark x="12" y="14.7" text-anchor="middle"
      font-size="8" fill="currentColor" stroke="none"
      lengthAdjust="spacingAndGlyphs">${escapeHtml(initials)}</text>
  </g>`;
}

export function renderDotsMenuIcon(activeGame) {
  const current = !activeGame?.done && activeGame?.players?.[activeGame.turn];
  const initials =
    current &&
    (current.autoPlayer === 1 || current.autoPlayer === 2 || typeof current.name === 'string')
      ? displayPlayerInitials(current)
      : '';
  const mark = initials.trim()
    ? renderPlayerMark(current, initials)
    : renderPlayerMark(defaultPlayer, displayPlayerInitials(defaultPlayer));

  return renderGameIcon(
    gameIds.dotsAndBoxes,
    `<g data-dots-menu-animation>
      <g opacity="0" stroke-dasharray="1">${stroke('M19 5.8q.5 6.3 0 12.5')}</g>
      <g opacity="0" stroke-dasharray="1">${stroke('M19 18.3q-7 .3-14-.3')}</g>
      ${mark}
    </g>`,
  );
}

const strokeTimings = [
  { delay: 500, duration: 500 },
  { delay: 1300, duration: 500 },
  { delay: 2100, duration: 340 },
  { delay: 2440, duration: 260 },
  { delay: 2700, duration: 400 },
];

export function mountDotsMenuIcon(container, reducedMotion, entering) {
  const drawing = container.querySelector('[data-dots-menu-animation]');
  if (!drawing) return;

  return bindMenuIconAnimation(drawing.ownerSVGElement, reducedMotion, entering, () => {
    const animations = Array.from(
      drawing.querySelectorAll('g[stroke-dasharray]'),
      (element, index) =>
        element.animate(
          [
            { opacity: 1, strokeDashoffset: '1' },
            { opacity: 1, strokeDashoffset: '0' },
          ],
          { ...strokeTimings[index], fill: 'forwards' },
        ),
    );
    const mark = drawing.querySelector('[data-dots-menu-player-mark]');
    if (mark) {
      mark.removeAttribute('textLength');
      if (mark.getComputedTextLength() > 10) mark.setAttribute('textLength', '10');
      const reveal = drawing.querySelector('[data-dots-menu-mark-reveal]');
      animations.push(
        reveal.animate([{ width: '0px' }, { width: '11px' }], {
          delay: 2100,
          duration: 1000,
          fill: 'forwards',
        }),
      );
    }
    animations.push(
      drawing.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: 4100,
        duration: 400,
        fill: 'forwards',
      }),
    );
    return animations;
  });
}
