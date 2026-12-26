import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame } from '../src/games/racetrack/Game.js';
import { renderRacetrack } from '../src/games/racetrack/view.js';
import { setLocale } from '../src/i18n.js';

test('each result offers both track choices and counts only this pair’s races', () => {
  setLocale('en');
  const players = [
    { id: 'ana', name: '<Ana>', color: '#008551' },
    { id: 'leo', name: 'Leo', color: '#e9b800' },
  ];
  const other = { id: 'other', name: 'Other' };
  const history = [
    { players, winnerId: 'ana' },
    { players: players.toReversed(), winnerId: 'ana' },
    { players, winnerId: 'leo' },
    { players, winnerId: null },
    { players: [players[0], other], winnerId: 'ana' },
    { players: [other, players[1]], winnerId: null },
  ];
  const game = { ...createGame(), players, done: true, winner: 0 };
  const html = renderRacetrack(game, {}, new Set(), { gameOver: true, history });

  for (const index of [0, 1]) {
    assert.match(
      html,
      new RegExp(`data-action="racetrack-rematch" data-result-action data-i="${index}">Rematch`),
    );
    assert.match(
      html,
      new RegExp(
        `data-action="racetrack-new-track" data-result-action data-i="${index}">New track`,
      ),
    );
  }
  assert.equal((html.match(/<dt>&lt;Ana&gt;<\/dt><dd>2<\/dd>/g) ?? []).length, 2);
  assert.equal((html.match(/<dt>Leo<\/dt><dd>1<\/dd>/g) ?? []).length, 2);
  assert.equal((html.match(/<dt>Draws<\/dt><dd>1<\/dd>/g) ?? []).length, 2);
});
