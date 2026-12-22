import assert from 'node:assert/strict';
import test from 'node:test';

import {
  matchingPlayer,
  resolveDraftPlayer,
  resolveSecondPlayerColor,
} from '../src/state/player-colors.js';
import { registerPlayers } from '../src/state/player-setup.js';

test('recognizes a saved player and restores the preferred color', () => {
  const players = [{ id: 'ada', name: 'Ada', color: '#FF77A8' }];
  const draft = [
    { name: '  ADA  ', color: '#FF004D' },
    { name: '', color: '#29ADFF' },
  ];

  const registered = resolveDraftPlayer(players, draft, 0);

  assert.equal(registered, players[0]);
  assert.equal(draft[0].id, 'ada');
  assert.equal(draft[0].color, '#FF77A8');
});

test('uses a temporary color when both profiles prefer the same ink', () => {
  const players = [
    { id: 'ada', name: 'Ada', color: '#FF004D' },
    { id: 'linus', name: 'Linus', color: '#FF004D' },
  ];
  const draft = [
    { id: 'ada', name: 'Ada', color: '#FF004D' },
    { name: 'Linus', color: '#29ADFF' },
  ];

  resolveDraftPlayer(players, draft, 1);

  assert.equal(draft[1].id, 'linus');
  assert.equal(draft[1].color, '#29ADFF');
  assert.equal(players[1].color, '#FF004D');
});

test('resolves a slot conflict without replacing a saved preference', () => {
  const players = [
    { id: 'ada', name: 'Ada', color: '#29ADFF' },
    { id: 'linus', name: 'Linus', color: '#29ADFF' },
  ];
  const draft = [
    { id: 'ada', name: 'Ada', color: '#29ADFF' },
    { id: 'linus', name: 'Linus', color: '#29ADFF' },
  ];

  resolveSecondPlayerColor(players, draft);

  assert.equal(draft[1].color, '#1D2B53');
  assert.equal(players[1].color, '#29ADFF');
});

test('does not match the same saved profile to both positions', () => {
  const players = [{ id: 'ada', name: 'Ada', color: '#FF004D' }];
  const draft = [
    { id: 'ada', name: 'Ada', color: '#FF004D' },
    { name: 'ada', color: '#29ADFF' },
  ];

  assert.equal(matchingPlayer(players, draft, 1), null);
});

test('reuses both saved profiles across games when the players share a name', () => {
  const options = { color: false };
  const profiles = [];
  const first = registerPlayers(profiles, [{ name: 'Alex' }, { name: 'Alex' }], options);
  assert.notEqual(first[0].id, first[1].id);

  const saved = [first[1], { ...first[0], name: '  aLEX  ' }];
  assert.deepEqual(registerPlayers(profiles, saved, options), [first[1], first[0]]);
  assert.equal(profiles.length, 2);
});

test('reserves the other player profile and ignores a saved ID for a different name', () => {
  const profiles = [
    { id: 'alex-one', name: 'Alex' },
    { id: 'alex-two', name: 'Alex' },
    { id: 'ben', name: 'Ben' },
  ];
  const draft = [{ id: 'ben', name: 'Alex' }, profiles[0]];

  assert.equal(matchingPlayer(profiles, draft, 0), profiles[1]);
  draft[0] = profiles[0];
  assert.equal(matchingPlayer(profiles, draft, 1), profiles[1]);
});
