import { renderIconSvg } from '../../game/game-picker.js';
import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';
import { hitStrokes } from './board-view.js';
import { boat, waves } from './icon-drawing.js';

export function renderBattleshipMenuIcon() {
  const mark = hitStrokes
    .map((stroke) => `<g opacity="0" stroke-dasharray="1"><path d="${stroke}" pathLength="1"/></g>`)
    .join('');
  return renderIconSvg(`
    <defs>
      <clipPath id="battleship-menu-waterline">
        <path data-menu-waterline d="${waves}H24V0H0V20.2Z"/>
      </clipPath>
    </defs>
    <path data-menu-rest d="${boat}${waves}"/>
    <g data-menu-motion data-battleship-menu-icon opacity="0">
      <g clip-path="url(#battleship-menu-waterline)">
        <g class="battleship-menu-boat">
          <path d="${boat}"/>
          <g class="battleship-menu-hit" transform="translate(12 15.2) scale(.105) translate(-20 -20)" stroke-width="8">${mark}</g>
        </g>
      </g>
      <path data-menu-waves d="${waves}"/>
    </g>
  `);
}

const resting = 'translateY(0) rotate(0deg)';
const roll = [
  resting,
  'translateY(-.65px) rotate(-4deg)',
  'translateY(.2px) rotate(0deg)',
  'translateY(-.65px) rotate(4deg)',
  resting,
];
const shake = [
  resting,
  'translateX(.55px) rotate(5deg)',
  'translateX(-.4px) rotate(-3deg)',
  resting,
];
const swell = [0, 0.45, -0.45, 0.45, -0.45, 0.45, -0.45, 0].map((offset) => ({
  transform: `translateX(${offset}px)`,
  easing: 'ease-in-out',
}));

function startAnimation(icon) {
  const ship = icon.querySelector('.battleship-menu-boat');
  const hit = icon.querySelector('.battleship-menu-hit');
  const submerged = 'translateY(18px)';
  const tilt = (transforms) =>
    transforms.map((transform) => ({ transform, easing: 'ease-in-out' }));

  const motion = { delay: 500, duration: 4300 };
  const wavesAndWaterline = ['[data-menu-waves]', '[data-menu-waterline]'].map((selector) =>
    icon.querySelector(selector).animate(swell, motion),
  );
  const drawHit = Array.from(hit.children, (stroke, index) =>
    stroke.animate(
      [
        { opacity: 1, strokeDashoffset: '1' },
        { opacity: 1, strokeDashoffset: '0' },
      ],
      { delay: 1800 + index * 250, duration: 250, fill: 'forwards' },
    ),
  );

  return [
    icon.querySelector('[data-menu-rest]').animate([{ opacity: 0 }, { opacity: 0 }], motion),
    icon.querySelector('[data-menu-motion]').animate([{ opacity: 1 }, { opacity: 1 }], motion),
    ...wavesAndWaterline,
    ...drawHit,
    ship.animate(tilt(roll), { delay: 500, duration: 1300 }),
    ship.animate(tilt(shake), { delay: 2300, duration: 400 }),
    ship.animate([{ transform: resting }, { transform: `${submerged} rotate(9deg)` }], {
      delay: 2700,
      duration: 800,
      easing: 'ease-in-out',
      fill: 'forwards',
    }),
    hit.animate([{ opacity: 0 }], { delay: 3500, duration: 0, fill: 'forwards' }),
    ship.animate([{ transform: `${submerged} rotate(0deg)` }, { transform: resting }], {
      delay: 4000,
      duration: 800,
      easing: 'ease-out',
      fill: 'forwards',
    }),
  ];
}

export function mountBattleshipMenuIcon(container, reducedMotion, entering) {
  const icon = container.querySelector('[data-battleship-menu-icon]')?.ownerSVGElement;
  if (!icon) return;
  return bindMenuIconAnimation(icon, reducedMotion, entering, () => startAnimation(icon));
}
