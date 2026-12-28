import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';
import { rabbit } from './art/conejo.js';

export function renderRabbitIconDrawing(animated = false) {
  const art = rabbit.replace('<svg ', '<svg x="4.5" y="2" width="15" height="21.5" ');
  return `<g${animated ? ' data-rabbit-icon-motion' : ''}>${art}</g>`;
}

export function mountRabbitMenuIcon(container, reducedMotion, entering) {
  const motion = container.querySelector('[data-rabbit-icon-motion]');
  if (!motion) return;
  return bindMenuIconAnimation(motion.ownerSVGElement, reducedMotion, entering, () => [
    motion.animate([{ transform: 'translate(-3px, 2px)' }, { transform: 'none' }], {
      duration: 320,
      easing: 'steps(2, end)',
    }),
  ]);
}
