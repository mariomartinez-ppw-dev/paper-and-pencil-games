import { palette } from '../../constants.js';
import { renderIconSvg } from '../../game/game-picker.js';
import { bindMenuIconAnimation } from '../../game/menu-icon-animation.js';
import { body, movingBody, renderRacetrackWheels } from './icon-drawing.js';

const stripWidth = 96;
const roadStroke = (1.45 * 64) / 24;
const stripeLengths = [5, 11, 19, 11, 5];
const stripeGap = 7;
const stripeTrainWidth = stripeLengths.reduce((sum, length) => sum + length) + stripeGap * 4;

function renderStripes() {
  let edge = 0;
  return stripeLengths
    .map((length) => {
      const start = edge - length + roadStroke / 2;
      const run = length - roadStroke;
      edge -= length + stripeGap;
      return `<path d="M${start} 4q${run / 2} -.45 ${run} 0"/>`;
    })
    .join('');
}

export function renderRacetrackMenuIcon() {
  return renderIconSvg(`
    <defs>
      <mask id="racetrack-menu-wheel-wells">
        <rect width="24" height="24" fill="white" stroke="none"/>
        ${renderRacetrackWheels(' fill="black" stroke="none"')}
      </mask>
    </defs>
    <path data-racetrack-body-rest d="${body}"/>
    <g data-racetrack-body-motion opacity="0" mask="url(#racetrack-menu-wheel-wells)">
      <path data-racetrack-body d="${movingBody}"/>
    </g>
    <g data-racetrack-wheels>${renderRacetrackWheels()}</g>
    <svg x="-6" y="20" width="36" height="3" viewBox="0 0 ${stripWidth} 8" overflow="hidden" pointer-events="none">
      <g data-racetrack-stripes stroke-width="${roadStroke}">${renderStripes()}</g>
    </svg>
  `);
}

const bodyDuration = 3400;
const roadDuration = 2400;

function animateRacetrack(icon) {
  const scale = icon.viewBox.baseVal.width / icon.getBoundingClientRect().width;
  const pose = (time, y = 0, angle = 0) => ({
    offset: time / bodyDuration,
    easing: 'ease-in-out',
    transform: `translateY(${y * scale}px) rotate(${angle}deg)`,
  });
  const poses = [
    pose(0),
    pose(75, -1),
    pose(150),
    pose(225, -0.8),
    pose(300),
    pose(375, -0.65),
    pose(450),
    pose(525, -0.4),
    pose(600),
    pose(790, 0, 3),
    pose(1300),
    pose(1525, -1),
    pose(1750),
    pose(1975, -1),
    pose(2200),
    pose(2500, 0, -3),
    pose(2700, 0, -2.2),
    pose(2950, 0, 0.7),
    pose(3180, 0, -0.25),
    pose(bodyDuration),
  ];
  const braking = 2 / 3;
  const roadTravel = stripWidth + stripeTrainWidth;
  const bodyTiming = { delay: 500, duration: bodyDuration };
  const rest = icon.querySelector('[data-racetrack-body-rest]');
  const moving = icon.querySelector('[data-racetrack-body-motion]');
  const stripes = icon.querySelector('[data-racetrack-stripes]');

  return [
    stripes.animate(
      [
        { transform: 'translateX(0)', easing: 'cubic-bezier(.3333, 0, .6667, .3333)' },
        {
          offset: braking,
          transform: `translateX(${roadTravel * braking}px)`,
          easing: 'cubic-bezier(.3333, .6667, .6667, 1)',
        },
        { transform: `translateX(${roadTravel}px)` },
      ],
      { delay: 1100, duration: roadDuration },
    ),
    rest.animate([{ opacity: 0 }, { opacity: 0 }], bodyTiming),
    moving.animate([{ opacity: 1 }, { opacity: 1 }], bodyTiming),
    icon.querySelector('[data-racetrack-body]').animate(poses, bodyTiming),
  ];
}

export function mountRacetrackMenuIcon(container, reducedMotion, entering, playerColor) {
  const stripes = container.querySelector('[data-racetrack-stripes]');
  if (!stripes) return;

  stripes.setAttribute('stroke', /^#[\da-f]{6}$/i.test(playerColor) ? playerColor : palette[7]);
  const icon = container.querySelector('.menu-page .game-icon');
  return bindMenuIconAnimation(icon, reducedMotion, entering, () => animateRacetrack(icon));
}
