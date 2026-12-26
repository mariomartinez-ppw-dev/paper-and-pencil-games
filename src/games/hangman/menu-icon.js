import { hangmanDrawing, renderIconSvg } from '../../game/game-picker.js';
import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';

const underlineCenters = [3, 9, 15, 21];
const strokes = [
  ...underlineCenters.map((x, index) => ({
    path: `M${x - 1.275} 17q1.275-.22 2.55 0`,
    delay: 800 + index * 125,
    duration: 125,
  })),
  // A, I, T, X appear in the order they are guessed.
  { path: 'M7.55 14q.7-3.3 1.5-5.8.8 2.8 1.4 5.8', delay: 1500, duration: 210 },
  { path: 'M8.06 12q.94-.12 1.9 0', delay: 1710, duration: 90 },
  { path: 'M21 8.3q-.14 2.9 0 5.7', delay: 2000, duration: 300 },
  { path: 'M1.55 8.4q1.45-.24 2.9-.12', delay: 2500, duration: 115 },
  { path: 'M3 8.34q-.08 2.85 0 5.66', delay: 2615, duration: 185 },
  { path: 'M13.55 8.3q1.45 3 2.9 5.7', delay: 3000, duration: 150 },
  { path: 'M16.45 8.3q-1.3 2.94-2.9 5.7', delay: 3150, duration: 150 },
];

export function renderHangmanMenuIcon() {
  const word = strokes
    .map(({ path }) => `<g opacity="0" stroke-dasharray="1"><path d="${path}" pathLength="1"/></g>`)
    .join('');
  return renderIconSvg(`
    <g data-hangman-menu-original>${hangmanDrawing}</g>
    <g data-hangman-menu-word>${word}</g>
  `);
}

function animateWord(icon, word) {
  const figure = icon.querySelector('[data-hangman-menu-original]');
  const animations = [];

  try {
    Array.from(word.children).forEach((stroke, index) => {
      const { delay, duration } = strokes[index];
      animations.push(
        stroke.animate(
          [
            { opacity: 1, strokeDashoffset: '1' },
            { opacity: 1, strokeDashoffset: '0' },
          ],
          { delay, duration, fill: 'forwards' },
        ),
      );
    });
    animations.push(
      word.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: 4000,
        duration: 400,
        fill: 'forwards',
      }),
    );
    const restore = figure.animate(
      [
        { opacity: 1 },
        { opacity: 0, offset: 300 / 4300 },
        { opacity: 0, offset: 3900 / 4300 },
        { opacity: 1 },
      ],
      { delay: 500, duration: 4300 },
    );
    animations.forEach((animation) => {
      animation.addEventListener('cancel', () => restore.cancel(), { once: true });
    });
    animations.push(restore);
    return animations;
  } catch {
    animations.forEach((animation) => animation.cancel());
    return [];
  }
}

export function mountHangmanMenuIcon(container, reducedMotion, entering) {
  const word = container.querySelector('[data-hangman-menu-word]');
  if (!word) return;

  const icon = word.ownerSVGElement;
  return bindMenuIconAnimation(icon, reducedMotion, entering, () => animateWord(icon, word));
}
