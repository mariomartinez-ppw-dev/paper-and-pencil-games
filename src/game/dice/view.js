import die1 from './dado-1.svg?raw';
import die2 from './dado-2.svg?raw';
import die3 from './dado-3.svg?raw';
import die4 from './dado-4.svg?raw';
import die5 from './dado-5.svg?raw';
import die6 from './dado-6.svg?raw';
import './dice.css';

const faces = [null, die1, die2, die3, die4, die5, die6];

export function renderDie(value, { pips = value } = {}) {
  let visible = 0;
  return faces[value]
    .replace('<svg ', '<svg class="pencil-die" aria-hidden="true" ')
    .replaceAll('<circle ', () => {
      return visible++ < pips ? '<circle ' : '<circle class="pencil-die-erased" ';
    });
}

export function renderDieFrames() {
  return `<span class="pencil-die-frames" data-die-frames aria-hidden="true">${faces
    .slice(1)
    .map((_, index) => `<span data-die-frame="${index + 1}" hidden>${renderDie(index + 1)}</span>`)
    .join('')}</span>`;
}
