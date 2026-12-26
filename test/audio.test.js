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

test('Four in a Row only plays impact buffers ready at landing', async (t) => {
  let finishFetch;
  let finishDecode;
  const fetchPending = new Promise((resolve) => {
    finishFetch = resolve;
  });
  const decodePending = new Promise((resolve) => {
    finishDecode = resolve;
  });
  const impactIds = [1, 2];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const sample = url.endsWith('frame.wav') ? 1 : url.endsWith('disc.wav') ? 2 : 0;
    if (sample) await fetchPending;
    return { ok: true, arrayBuffer: async () => new Uint8Array([sample]).buffer };
  });
  const played = [];
  const decoded = [];
  const context = {
    state: 'running',
    async decodeAudioData(sample) {
      const id = new Uint8Array(sample)[0];
      if (id) {
        decoded.push(id);
        await decodePending;
      }
      return { id };
    },
    createBufferSource: () => ({
      connect() {},
      start() {
        played.push(this.buffer.id);
      },
    }),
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

  const settings = { sound: true, fourInARowMoveSound: true };
  const audio = createAudioService(settings);
  audio.prepareFourImpacts();
  audio.unlock();
  audio.playFourImpact(true);
  finishFetch();
  await setImmediate();
  assert.deepEqual(decoded, impactIds);

  audio.playFourImpact(false);
  finishDecode();
  await setImmediate();
  assert.deepEqual(played, []);

  audio.playFourImpact(true);
  audio.playFourImpact(false);
  settings.fourInARowMoveSound = false;
  audio.playFourImpact(true);
  settings.fourInARowMoveSound = true;
  context.state = 'suspended';
  audio.playFourImpact(false);
  assert.deepEqual(played, impactIds);
});

test('short pencil strokes end on time and continuous strokes use a full-length sample', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: true,
    arrayBuffer: async () => new Uint8Array([url.endsWith('stroke-3.wav') ? 19 : 14]).buffer,
  }));
  t.mock.method(Math, 'random', () => 0.5);
  const played = [];
  const context = {
    state: 'running',
    currentTime: 1,
    decodeAudioData: async (sample) => ({ duration: new Uint8Array(sample)[0] / 100 }),
    createBufferSource: () => ({
      connect: (gain) => gain,
      playbackRate: {},
      start(time) {
        played.push({
          length: this.buffer.duration,
          rate: this.playbackRate.value,
          start: time,
          ...(this.loop ? { loopStart: this.loopStart, loopEnd: this.loopEnd } : {}),
        });
      },
      stop(time) {
        played.at(-1).end = time;
      },
    }),
    createGain: () => ({
      connect() {},
      gain: { setValueAtTime() {}, linearRampToValueAtTime() {} },
    }),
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

  const audio = createAudioService({ sound: true, ticTacToeMoveSound: true });
  audio.unlock();
  await setImmediate();
  audio.playPencilStroke('ticTacToeMoveSound', { duration: 90 });
  audio.playPencilStroke('ticTacToeMoveSound', { duration: 180, continuous: true });
  audio.playPencilStroke('ticTacToeMoveSound', { duration: 200, continuous: true });
  audio.playPencilStroke('ticTacToeMoveSound', { duration: 250, continuous: true });

  assert.deepEqual(played, [
    { length: 0.14, rate: 1, start: 1, end: 1.09 },
    { length: 0.19, rate: 1, start: 1, end: 1.18 },
    { length: 0.19, rate: 0.95, start: 1, end: 1.2 },
    { length: 0.14, rate: 1, start: 1, end: 1.25, loopStart: 0.14 * 0.22, loopEnd: 0.14 * 0.8 },
  ]);
});
