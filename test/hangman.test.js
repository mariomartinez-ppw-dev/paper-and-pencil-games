import assert from 'node:assert/strict';
import test from 'node:test';

import HangmanGame, { hydrateHangmanGame } from '../src/games/hangman/Game.js';
import { completeGameStore, ensureRegisteredGamePlayers } from '../src/game/controller.js';
import { hangmanPlayerStats } from '../src/state/app-store.js';

const players = [{ name: 'Uno' }, { name: 'Dos' }];

test('accepts Spanish words and treats accents as their base vowels while preserving Ñ', () => {
  const game = new HangmanGame('PINGÜINO', players);
  for (const letter of 'PINGUINO') game.guess(letter);
  assert.equal(game.done, true);
  assert.equal(game.winner, 1);

  const eneGame = new HangmanGame('NIÑO', players);
  eneGame.guess('N');
  assert.equal(eneGame.guessed.includes('N'), true);
  assert.equal(eneGame.guessed.includes('Ñ'), false);
  eneGame.guess('Ñ');
  assert.equal(eneGame.errors, 0);

  const distinctLetters = new HangmanGame('ÑUBE', players);
  distinctLetters.guess('N');
  assert.equal(distinctLetters.errors, 1);
  assert.equal(distinctLetters.done, false);
  distinctLetters.guess('Ñ');
  distinctLetters.guess('U');
  distinctLetters.guess('B');
  distinctLetters.guess('E');
  assert.equal(distinctLetters.winner, 1);
});

test('wins on all letters, rejects repeated guesses and ends after eight mistakes', () => {
  const game = new HangmanGame('CASA', players);
  assert.ok(game.guess('C'));
  assert.equal(game.guess('C'), null);
  game.guess('A');
  game.guess('S');
  assert.equal(game.done, true);
  assert.equal(game.winner, 1);
  assert.equal(game.guess('Z'), null);

  const failed = new HangmanGame('SOL', players);
  for (const letter of 'BCDEFGH') failed.guess(letter);
  assert.equal(failed.done, false);
  failed.guess('J');
  assert.equal(failed.errors, 8);
  assert.equal(failed.winner, 0);
});

test('validates word length and restores saved games', () => {
  assert.throws(() => new HangmanGame('AB', players));
  assert.throws(() => new HangmanGame('NO HAY', players));
  const game = new HangmanGame('CASA', players);
  game.guess('C');
  assert.deepEqual(hydrateHangmanGame(JSON.parse(JSON.stringify(game))).guessed, ['C']);
});

test('preserves the six-error limit for legacy saved rounds', () => {
  const game = hydrateHangmanGame({
    word: 'SOL',
    players,
    proposer: 0,
    guesser: 1,
    guessed: ['B', 'C', 'D', 'E', 'F'],
    errors: 5,
    done: false,
    winner: null,
    turn: 1,
  });

  assert.equal(game.maxErrors, 6);
  game.guess('G');
  assert.equal(game.done, true);
  assert.equal(game.errors, 6);
  assert.equal(game.winner, 0);
});

test('restores legacy unnamed players with visible automatic names', () => {
  const game = new HangmanGame('CASA', [{ name: '' }, { name: '' }]);
  const restored = hydrateHangmanGame(JSON.parse(JSON.stringify(game)));

  assert.equal(restored.players[0].autoPlayer, 1);
  assert.equal(restored.players[1].autoPlayer, 2);
});

test('registers legacy players before storing a completed round', () => {
  const game = hydrateHangmanGame({
    word: 'SOL',
    players: [
      { name: '', color: '#FF004D' },
      { name: '', color: '#29ADFF' },
    ],
    proposer: 0,
    guesser: 1,
    guessed: ['S', 'O'],
    errors: 0,
    done: false,
    winner: null,
    turn: 1,
  });
  const registeredPlayers = [];
  ensureRegisteredGamePlayers(game, registeredPlayers, (player, index) => {
    const registered = { ...player, id: `player-${index + 1}` };
    registeredPlayers.push(registered);
    return registered;
  });
  game.guess('L');

  const gameStore = { history: [], active: game };
  completeGameStore(gameStore, game, {
    players: game.players,
    winnerId: game.players[game.winner].id,
  });
  const store = { players: registeredPlayers, games: { hangman: gameStore } };

  assert.deepEqual(
    game.players.map((player) => player.id),
    ['player-1', 'player-2'],
  );
  assert.equal(hangmanPlayerStats(store, 'player-2').wins, 1);
});
