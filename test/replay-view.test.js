import assert from 'node:assert/strict';
import test from 'node:test';

import { renderReplayControls } from '../src/game/shared-view.js';
import { setLocale } from '../src/i18n.js';

test('renders accessible replay controls with progress and player orientation', () => {
  setLocale('es');
  const html = renderReplayControls({
    moveIndex: 2,
    totalMoves: 5,
    playing: false,
    speed: 1,
    viewerSide: 1,
  });

  assert.match(html, /class="replay-controls floating-window top"/);
  assert.match(html, /Jugada 2 de 5/);
  assert.match(html, /aria-valuenow="2"/);
  assert.match(html, /style="width:40%"/);
  assert.match(html, /data-action="replay-start"/);
  assert.match(html, /data-action="replay-previous"/);
  assert.match(html, /data-action="replay-toggle"/);
  assert.match(html, /aria-label="Reproducir repetición"/);
  assert.match(html, /data-action="replay-next"/);
  assert.match(html, /data-action="replay-speed"/);
  assert.match(html, />1×<\/button>/);
  assert.match(html, /data-action="replay-results">← Resultados/);
  setLocale('en');
});

test('disables backward controls at the start and forward controls at the end', () => {
  const start = renderReplayControls({
    moveIndex: 0,
    totalMoves: 3,
    playing: false,
    speed: 1,
    viewerSide: 0,
  });
  const end = renderReplayControls({
    moveIndex: 3,
    totalMoves: 3,
    playing: false,
    speed: 2,
    viewerSide: 0,
  });

  assert.match(start, /class="replay-controls floating-window bottom"/);
  assert.match(start, /data-action="replay-start"[^>]+disabled/);
  assert.match(start, /data-action="replay-previous"[^>]+disabled/);
  assert.match(end, /data-action="replay-toggle"[^>]+disabled/);
  assert.match(end, /data-action="replay-next"[^>]+disabled/);
  assert.match(end, /Final · 3 of 3/);
});
