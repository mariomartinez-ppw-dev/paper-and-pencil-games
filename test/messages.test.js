import assert from 'node:assert/strict';
import test from 'node:test';

import { captureMessage } from '../src/game/messages.js';

test('returns a capture message each time a streak reaches a new level', () => {
  assert.equal(captureMessage(0, 1), '');
  assert.equal(captureMessage(1, 2), '');
  assert.equal(captureMessage(2, 3), 'Nice move!');
  assert.equal(captureMessage(3, 4), 'Great streak!');
  assert.equal(captureMessage(4, 5), 'Amazing run!');
  assert.equal(captureMessage(5, 6), '');
  assert.equal(captureMessage(6, 7), '');
});

test('returns only the highest new level when a move closes two boxes', () => {
  assert.equal(captureMessage(2, 4), 'Great streak!');
  assert.equal(captureMessage(3, 5), 'Amazing run!');
});

test('returns no message when a move captures no boxes', () => {
  assert.equal(captureMessage(0, 0), '');
  assert.equal(captureMessage(5, 5), '');
});
