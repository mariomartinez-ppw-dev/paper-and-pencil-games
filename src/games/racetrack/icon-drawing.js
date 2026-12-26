const outline =
  'M2.8 15.8v-2.5q0-1 1.1-1.3l3.1-.6 2.5-3.8q.6-.8 1.5-.8h4.9q.8 0 1.4.8l2.2 3.5 1.4.7q.7.4.7 1.2v2.8';
const windows = 'M8 11.3h10.9m-5.6-4.4v4.4';

export const body = `${outline}h-2.4m-4 0H9.1m-4 0H2.8${windows}`;
export const movingBody = `${outline}H2.8${windows}`;

export function renderRacetrackWheels(attributes = '') {
  return [7.1, 17.2].map((x) => `<circle cx="${x}" cy="15.8" r="2"${attributes}/>`).join('');
}
