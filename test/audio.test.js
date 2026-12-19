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

test('a synchronized pencil stroke skips unloaded samples and never queues a late sound', async (t) => {
  let finishLoading;
  const loading = new Promise((resolve) => {
    finishLoading = resolve;
  });
  t.mock.method(globalThis, 'fetch', () => loading);
  t.mock.method(Math, 'random', () => 0);
  const played = [];
  const context = {
    state: 'running',
    decodeAudioData: async () => ({}),
    createBufferSource: () => ({
      connect: (gain) => gain,
      playbackRate: {},
      start() {
        played.push(this.buffer);
      },
    }),
    createGain: () => ({ connect() {}, gain: {} }),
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

  const settings = { sound: true, dotsMoveSound: true };
  const audio = createAudioService(settings);
  audio.unlock();
  audio.playPencilStroke('dotsMoveSound');
  finishLoading({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) });
  await setImmediate();
  assert.equal(played.length, 0);

  audio.playPencilStroke('dotsMoveSound');
  audio.playPencilStroke('dotsMoveSound');
  assert.equal(played.length, 2);
  assert.notEqual(played[0], played[1]);

  settings.dotsMoveSound = false;
  audio.playPencilStroke('dotsMoveSound');
  settings.dotsMoveSound = true;
  settings.sound = false;
  audio.playPencilStroke('dotsMoveSound');
  assert.equal(played.length, 2);
});
