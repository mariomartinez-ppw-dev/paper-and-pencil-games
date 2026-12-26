import { renderGameIcon } from '../../game/game-picker.js';
import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';
import { gameIds } from '../registry.js';
import { hatchLines } from './icon-drawing.js';

export function renderHexMenuIcon() {
  const stroke = (line) =>
    `<g opacity="0" stroke-dasharray="1"><path d="${line}" pathLength="1"/></g>`;
  return renderGameIcon(
    gameIds.hex,
    '',
    `<g data-hex-menu-animation opacity="0">
      <g data-hex-menu-extra>${hatchLines.slice(0, 2).map(stroke).join('')}</g>
      ${hatchLines.slice(2).map(stroke).join('')}
    </g>`,
  );
}

function animateHatch(rest, drawing) {
  const extra = drawing.querySelector('[data-hex-menu-extra]');
  const strokes = drawing.querySelectorAll('g[stroke-dasharray]');
  const animations = [];

  try {
    strokes.forEach((stroke, index) => {
      animations.push(
        stroke.animate(
          [
            { opacity: 1, strokeDashoffset: '1' },
            { opacity: 1, strokeDashoffset: '0' },
          ],
          { delay: 1100 + index * 340, duration: 340, fill: 'forwards' },
        ),
      );
    });
    animations.push(
      drawing.animate([{ opacity: 1 }, { opacity: 1 }], { delay: 1100, duration: 3000 }),
    );
    animations.push(
      rest.animate([{ opacity: 1 }, { opacity: 0, offset: 300 / 3600 }, { opacity: 0 }], {
        delay: 500,
        duration: 3600,
      }),
    );
    const fade = extra.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: 3600,
      duration: 500,
      fill: 'forwards',
    });
    animations.forEach((animation) => {
      animation.addEventListener('cancel', () => fade.cancel(), { once: true });
    });
    animations.push(fade);
    return animations;
  } catch {
    animations.forEach((animation) => animation.cancel());
    return [];
  }
}

export function mountHexMenuIcon(container, reducedMotion, entering) {
  const drawing = container.querySelector('[data-hex-menu-animation]');
  if (!drawing) return;

  const icon = drawing.ownerSVGElement;
  const rest = icon.querySelector('[data-hex-icon-hatch]');
  return bindMenuIconAnimation(icon, reducedMotion, entering, () => animateHatch(rest, drawing));
}
