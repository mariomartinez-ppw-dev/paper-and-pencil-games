import assert from 'node:assert/strict';
import test from 'node:test';

import { nearestAvailableSpot, snapDistanceForCanvas } from '../src/games/sprouts/input.js';

const spots = [
  { id: 0, x: 100, y: 100, degree: 0 },
  { id: 1, x: 145, y: 100, degree: 0 },
  { id: 2, x: 200, y: 100, degree: 3 },
];

test('scales Sprouts pointer capture distances from CSS pixels to board units', () => {
  assert.equal(snapDistanceForCanvas(500, 'mouse'), 64);
  assert.equal(snapDistanceForCanvas(500, 'mouse', true), 88);
  assert.equal(snapDistanceForCanvas(400, 'touch'), 100);
  assert.equal(snapDistanceForCanvas(400, 'touch', true), 130);
});

test('chooses the nearest available spot and ignores full spots', () => {
  assert.equal(nearestAvailableSpot(spots, { x: 126, y: 100 }, 40)?.id, 1);
  assert.equal(nearestAvailableSpot(spots, { x: 195, y: 100 }, 40), undefined);
});

test('keeps the current snap target until the wider release boundary is left', () => {
  assert.equal(nearestAvailableSpot(spots, { x: 137, y: 100 }, 20, 0, 40)?.id, 0);
  assert.equal(nearestAvailableSpot(spots, { x: 141, y: 100 }, 20, 0, 40)?.id, 1);
});
