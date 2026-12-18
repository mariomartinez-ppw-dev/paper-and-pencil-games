import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';

import { createAudioService } from '../src/services/audio.js';

test('rechecks the game sound setting when queued pencil strokes finish loading', async (t) => {
  let finishLoading;
  const loading = new Promise((resolve) => {
    finishLoading = resolve;
  });
  t.mock.method(globalThis, 'fetch', () => loading);
  const start = t.mock.fn();
  const output = { connect: () => output, gain: {} };
  const context = {
    decodeAudioData: async () => ({}),
    createBufferSource: () => ({ connect: () => output, playbackRate: {}, start }),
    createGain: () => output,
  };

  globalThis.window = {
    AudioContext: function () {
      return context;
    },
  };
  globalThis.document = { addEventListener() {} };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });

  const settings = { sound: true, dotsMoveSound: true, hexMoveSound: true };
  const audio = createAudioService(settings);
  audio.playMove(0, 'dotsMoveSound');
  audio.playMove(0, 'hexMoveSound');
  settings.dotsMoveSound = false;

  finishLoading({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) });
  await setImmediate();
  assert.equal(start.mock.callCount(), 1);
});
