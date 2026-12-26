import { copyValidTrack } from '../track.js';

export function requestTrack(options, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    const finish = (callback, value) => {
      signal.removeEventListener('abort', abort);
      worker.terminate();
      callback(value);
    };
    const abort = () => finish(reject, signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    worker.addEventListener(
      'message',
      ({ data }) => {
        const track = copyValidTrack(data?.result?.track);
        if (track) finish(resolve, track);
        else finish(reject, new Error(data?.error ?? 'Invalid Racetrack worker response'));
      },
      { once: true },
    );
    worker.addEventListener('error', () => finish(reject, new Error('Racetrack worker failed')), {
      once: true,
    });
    worker.addEventListener(
      'messageerror',
      () => finish(reject, new Error('Racetrack worker response could not be read')),
      { once: true },
    );
    try {
      worker.postMessage({ options });
    } catch (error) {
      finish(reject, error);
    }
  });
}
