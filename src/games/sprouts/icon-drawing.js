const curve = 'M4.6 15.9Q6.5 4.2 13 9.6q3 2.5 6.4.8';

export function renderSproutsIconDrawing() {
  return `<g data-sprouts-icon-connection>
    <path data-sprouts-icon-curve d="${curve}" pathLength="1"/>
    <circle data-sprouts-icon-center cx="11" cy="8.4" r="1.6" fill="currentColor" stroke="none"/>
  </g>
  <g data-sprouts-icon-endpoints fill="currentColor" stroke="none">
    <circle cx="4.6" cy="15.9" r="1.65"/>
    <circle cx="19.4" cy="10.4" r="1.65"/>
  </g>`;
}
