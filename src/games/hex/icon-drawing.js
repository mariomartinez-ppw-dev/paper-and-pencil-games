const outline = 'M8 3.9l8.2-.2 4.7 8.4-4.9 8.2-8.1-.2L3.1 12Z';

// Parallel to the lower-right side. Endpoints lie on the hexagon inset by 2.05 SVG units.
export const hatchLines = [
  'M5.78911 12.4536L9.69982 5.90915',
  'M7.32358 14.93944L12.7644 5.8344',
  'M8.85806 17.42529L15.42376 6.4378',
  'M11.45554 18.13223L16.91552 8.99511',
  'M14.43155 18.20571L18.40729 11.55243',
];

export function renderHexIconDrawing() {
  return `<path d="${outline}"/><g data-hex-icon-hatch>${hatchLines
    .slice(2)
    .map((line) => `<path d="${line}" opacity=".68"/>`)
    .join('')}</g>`;
}
