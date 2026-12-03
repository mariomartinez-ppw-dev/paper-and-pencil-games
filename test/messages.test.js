import assert from 'node:assert/strict';
import test from 'node:test';

import { captureMessage } from '../src/game/messages.js';

test('only returns capture messages for streaks of three or more boxes', () => {
  assert.equal(captureMessage(0), '');
  assert.equal(captureMessage(1), '');
  assert.equal(captureMessage(2), '');
  assert.equal(captureMessage(3), 'Nice move!');
  assert.equal(captureMessage(4), 'Great streak!');
  assert.equal(captureMessage(5), 'Amazing run!');
  assert.equal(captureMessage(9), 'Amazing run!');
});
