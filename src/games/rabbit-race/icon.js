import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';

// Drawing supplied with the Rabbit Race references.
const rabbitDie = `<g style="stroke:var(--ink,#23283A);fill:var(--pap,transparent)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M-9 -8Q-19 -34 -10 -36Q-2 -36 -3 -9Z"/><path d="M9 -8Q19 -34 10 -36Q2 -36 3 -9Z"/><path d="M-15 -11Q0 -12.500 15 -11Q20 -11 20 -6Q21 8 20 21Q20 26 15 26Q0 27.500 -15 26Q-20 26 -20 21Q-21 8 -20 -6Q-20 -11 -15 -11Z"/><g stroke="none" style="fill:var(--ink,#23283A)"><g><circle cx="-9" cy="2" r="3.500"/><circle cx="9" cy="2" r="3.500"/></g><circle cx="0" cy="14" r="4" style="fill:var(--or,#CF6A1F)"/></g></g>`;

export function renderRabbitIconDrawing(animated = false) {
  const art = animated
    ? rabbitDie
        .replace('<path ', '<path data-rabbit-ear ')
        .replace('<g><circle', '<g data-rabbit-eyes><circle')
    : rabbitDie;
  return `<g transform="translate(12 12.5) scale(.30)"><g class="rabbit-icon-motion"${animated ? ' data-rabbit-icon-motion' : ''}>${art}</g></g>`;
}

export function mountRabbitMenuIcon(container, reducedMotion, entering) {
  const motion = container.querySelector('[data-rabbit-icon-motion]');
  if (!motion) return;
  return bindMenuIconAnimation(motion.ownerSVGElement, reducedMotion, entering, () => {
    const timing = { duration: 840, easing: 'steps(1, end)' };
    const jump = [
      'none',
      'translateY(-5px) rotate(-6deg)',
      'translateY(-9px) rotate(5deg)',
      'translateY(-5px) rotate(3deg)',
      'rotate(-4deg)',
      'none',
      'none',
    ];
    const ear = ['none', 'rotate(-9deg)', 'rotate(-14deg)', 'rotate(7deg)', 'none'];
    return [
      motion.animate(
        jump.map((transform) => ({ transform })),
        timing,
      ),
      motion.querySelector('[data-rabbit-ear]').animate(
        ear.map((transform) => ({ transform })),
        timing,
      ),
      motion.querySelector('[data-rabbit-eyes]').animate(
        [
          { opacity: 1, offset: 0 },
          { opacity: 0, offset: 0.72 },
          { opacity: 1, offset: 0.87 },
          { opacity: 1, offset: 1 },
        ],
        timing,
      ),
    ];
  });
}
