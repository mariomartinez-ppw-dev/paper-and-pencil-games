import { generateTrack } from './generate.js';

self.addEventListener('message', ({ data }) => {
  const { id, options } = data ?? {};
  try {
    self.postMessage({ id, result: generateTrack(options) });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
});
