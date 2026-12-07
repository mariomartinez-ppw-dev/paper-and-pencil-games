import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

async function loadServiceWorker(cacheNames, currentResponse) {
  const listeners = new Map();
  const deleted = [];
  const opened = [];
  const source = (await readFile(new URL('../public/sw.js', import.meta.url), 'utf8'))
    .replace('__BUILD_CACHE__', 'paper-pencil-games-current')
    .replace('__BUILD_FILES__', '[]');
  const currentCache = {
    addAll: async () => {},
    match: async () => currentResponse,
  };
  const context = {
    URL,
    Response,
    caches: {
      keys: async () => cacheNames,
      delete: async (name) => {
        deleted.push(name);
        return true;
      },
      open: async (name) => {
        opened.push(name);
        return currentCache;
      },
      match: async () => {
        throw new Error('Fetches must not search obsolete caches');
      },
    },
    self: {
      location: { origin: 'https://example.test' },
      addEventListener: (type, listener) => listeners.set(type, listener),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
  };

  vm.runInNewContext(source, context);
  return { listeners, deleted, opened };
}

test('service worker removes current and legacy app caches from older builds', async () => {
  const current = 'paper-pencil-games-current';
  const { listeners, deleted } = await loadServiceWorker(
    [current, 'paper-pencil-games-previous', 'dots-paper-legacy', 'unrelated-cache'],
    null,
  );
  let activation;

  listeners.get('activate')({ waitUntil: (promise) => (activation = promise) });
  await activation;

  assert.deepEqual(deleted.sort(), ['dots-paper-legacy', 'paper-pencil-games-previous']);
});

test('service worker serves files only from the current build cache', async () => {
  const currentResponse = { version: 'current' };
  const { listeners, opened } = await loadServiceWorker([], currentResponse);
  let response;
  const request = {
    method: 'GET',
    url: 'https://example.test/index.html',
    headers: { get: () => null },
  };

  listeners.get('fetch')({ request, respondWith: (promise) => (response = promise) });

  assert.equal(await response, currentResponse);
  assert.deepEqual(opened, ['paper-pencil-games-current']);
});
