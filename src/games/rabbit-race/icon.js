import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';
import { rabbit } from './art/conejo.js';

export function renderRabbitIconDrawing(animated = false) {
  const art = rabbit.replace('<svg ', '<svg x="4.5" y="2" width="15" height="21.5" ');
  return `<g${animated ? ' data-rabbit-icon-motion' : ''}>${art}</g>`;
}

export function mountRabbitMenuIcon(container, reducedMotion, entering) {
  const motion = container.querySelector('[data-rabbit-icon-motion]');
  if (!motion) return;
  const eyes = motion.querySelector('[data-rabbit-icon-eyes]');
  const ear = motion.querySelector('[data-rabbit-icon-ear]');
  const upright = { d: `path('${ear.getAttribute('d')}')`, easing: 'ease-in-out' };
  return bindMenuIconAnimation(motion.ownerSVGElement, reducedMotion, entering, () => [
    eyes.animate(
      [
        { transform: 'scaleY(1)' },
        { transform: 'scaleY(0.24)', offset: 0.38 },
        { transform: 'scaleY(0.24)', offset: 0.56 },
        { transform: 'scaleY(1)' },
      ],
      { delay: 650, duration: 420, easing: 'ease-in-out' },
    ),
    ear.animate(
      [
        upright,
        { d: "path('M5 -9Q12 -24 7 -19Q3 -16 1 -10')", offset: 0.22, easing: 'ease-in-out' },
        { ...upright, offset: 0.46 },
        { d: "path('M5 -9Q12 -24 7 -21Q2 -18 1 -10')", offset: 0.68, easing: 'ease-in-out' },
        upright,
      ],
      { delay: 1370, duration: 720 },
    ),
    motion.animate(
      [
        { transform: 'translateX(-3.5px)', easing: 'ease-out' },
        { transform: 'translate(-1.75px, -2px)', offset: 0.45, easing: 'ease-in' },
        { transform: 'translate(0)' },
      ],
      { delay: 2250, duration: 360, fill: 'backwards' },
    ),
  ]);
}
