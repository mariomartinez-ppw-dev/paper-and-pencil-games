import assert from 'node:assert/strict';
import test from 'node:test';

import Game from '../src/game/Game.js';
import { renderCelebration } from '../src/game/shared-view.js';
import {
  renderGame,
  renderGameOptions,
  renderGameOver,
  renderRestartConfirmation,
} from '../src/game/view.js';
import { setLocale } from '../src/i18n.js';

test('renders captured boxes below uniform player strokes and hides controls in a dialog', () => {
  const players = [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ];
  const game = new Game(3, players);
  game.turn = 0;
  game.play('h', 0, 0);
  game.play('h', 1, 0);
  game.play('v', 0, 0);
  game.play('v', 0, 1);
  game.play('h', 2, 1);
  game.play('v', 1, 2);

  const html = renderGame(game, { sound: true, ambient: false });

  const fill = '<path d="M22 22h84v84h-84Z" fill="#1d2b53" stroke="none" fill-opacity=".85"/>';
  const edges = [...html.matchAll(/<path class="board-edge"[^>]* stroke="(#[\da-f]+)"[^>]*>/g)];
  assert.equal(edges.length, 6);
  assert.equal(edges.filter(([, color]) => color === '#ff004d').length, 3);
  assert.equal(edges.filter(([, color]) => color === '#1d2b53').length, 3);
  assert.ok(html.includes(fill) && html.indexOf(fill) < html.indexOf(edges[0][0]));
  for (const [edge] of edges) {
    assert.match(edge, /stroke-linecap="round"/);
  }
  assert.match(html, /<dialog id="game-options"/);
  assert.match(
    html,
    /class="tools"><button[^>]*data-action="open-game-options"[^>]*><svg[^>]*>.*<\/svg>Pause game<\/button>/,
  );
  assert.match(html, /id="game-options-title">Game paused<\/h2>/);
  assert.match(html, /Move and box capture sounds: On/);
  assert.match(html, /Classroom ambience: Off/);
  assert.match(html, /<dialog[^>]*>[\s\S]*Restart match<\/button>/);
  assert.match(
    html,
    /<\/section><\/div>\s*<\/div>\s*<\/div>\s*<button type="button" class="game-options-exit" data-action="pause">Exit to menu<\/button>/,
  );
});

test('configures the shared options menu for a specific game', () => {
  setLocale('en');
  const html = renderGameOptions(
    { sound: true, ambient: false },
    { gameId: 'hangman', activeGames: new Map([['hex', {}]]) },
  );

  assert.match(html, /data-action="hangman-menu">Exit to menu/);
  assert.match(
    html,
    /<section class="settings-section game-options-section">[\s\S]*data-sound-setting="hangmanKeySound"[\s\S]*Classroom ambience: Off<\/button>\s*<\/section>/,
  );
  assert.doesNotMatch(html, /data-action="pause"|id="game-options-sound"/);
  assert.match(html, /Resume game<\/button>[\s\S]*Restart match<\/button>[\s\S]*Switch game/);
  assert.match(html, /data-game="racetrack"/);
  assert.equal((html.match(/data-action="switch-game"/g) ?? []).length, 10);
  assert.match(html, /data-game="hangman"[^>]+aria-current="true" disabled/);
  assert.match(html, /data-game="hex" aria-label="Hex · Game in progress"/);
  const menuHtml = renderGameOptions({}, { fromMenu: true });
  assert.match(menuHtml, /id="game-options-title">Game options<\/h2>/);
  assert.doesNotMatch(menuHtml, /Switch game|Restart match/);
});

test('asks both named players to confirm a restart from their side', () => {
  const game = new Game(3, [
    { name: '<Ada>', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);

  const html = renderRestartConfirmation(game.players, new Set([0]));

  assert.match(html, /All lines and captured boxes will be lost/);
  assert.match(html, /&lt;Ada&gt;/);
  assert.doesNotMatch(html, /<Ada>/);
  assert.match(html, /data-i="0" disabled/);
  assert.match(html, /data-i="1"/);
  assert.match(html, /Waiting for the other player/);
  assert.match(html, /restart-side top"><h2[^>]*>Restart match\?<\/h2>[\s\S]*data-i="1"/);
  assert.match(html, /restart-side bottom"><h2[^>]*>Restart match\?<\/h2>[\s\S]*data-i="0"/);
});

test('keeps the shared pause button across turns and offers restart only in the dialog', () => {
  const game = new Game(3, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);

  const initial = renderGame(game, { sound: true, ambient: true });
  game.play('h', 0, 0);
  const played = renderGame(game, { sound: true, ambient: true });
  const triggers = /<button[^>]*data-action="open-game-options"[^>]*>.*?<\/button>/g;
  const initialTriggers = initial.match(triggers);
  assert.equal(initialTriggers.length, 1);
  assert.deepEqual(played.match(triggers), initialTriggers);
  for (const html of [initial, played]) {
    const [board, dialog] = html.split('<dialog');
    assert.doesNotMatch(board, /request-restart/);
    assert.match(dialog, /class="danger-action" data-action="request-restart">Restart match/);
  }
});

test('colors only the active player frame with that player ink', () => {
  const game = new Game(3, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#29adff' },
  ]);
  game.turn = 0;

  const firstTurn = renderGame(game, { sound: true, ambient: true });

  assert.match(
    firstTurn,
    /class="player bottom active"><div class="player-turn" style="--player-turn-color:#ff004d"><svg class="player-turn-outline"/,
  );
  assert.doesNotMatch(firstTurn, /class="player top"><div class="player-turn" style=/);
  assert.match(firstTurn, />Your turn<\/small>/);
  assert.match(firstTurn, />Waiting<\/small>/);

  game.turn = 1;
  const secondTurn = renderGame(game, { sound: true, ambient: true });

  assert.match(
    secondTurn,
    /class="player top active"><div class="player-turn" style="--player-turn-color:#29adff"><svg class="player-turn-outline"/,
  );
  assert.doesNotMatch(secondTurn, /class="player bottom"><div class="player-turn" style=/);

  game.done = true;
  assert.doesNotMatch(
    renderGameOver(game),
    /class="player (?:top|bottom) active|player-turn-outline/,
  );
});

test('marks only the last line, including the first and final moves', () => {
  const game = new Game(3, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);
  const settings = { sound: true, ambient: true };

  assert.doesNotMatch(renderGame(game, settings), /data-last-move/);
  game.play('h', 0, 0);
  assert.match(renderGame(game, settings), /d="M22 22 Q64 20\.5 106 22"[^>]+ data-last-move\/>/);

  game.play('v', 0, 1);
  game.done = true;
  const html = renderGame(game, settings);
  assert.match(html, /d="M106 22 Q107\.5 64 106 106"[^>]+ data-last-move\/>/);
  assert.equal(html.match(/data-last-move\/>/g)?.length, 1);
  assert.doesNotMatch(html, /data-last-move-outline/);
  assert.match(renderGameOver(game), /data-last-move\/>/);

  game.replaying = true;
  assert.doesNotMatch(renderGame(game, settings), /data-last-move/);
});

test('offers an in-game color selector without the opponent color', () => {
  const game = new Game(3, [
    { name: 'Ada', color: '#ffec27' },
    { name: 'Linus', color: '#1d2b53' },
  ]);

  const html = renderGame(game, { sound: true, ambient: true }, '', 0, new Set([0]));

  assert.match(html, /data-action="toggle-color" data-i="0"/);
  assert.match(html, /class="player bottom [^"]*color-open"/);
  assert.match(html, /id="color-selector-0"/);
  assert.match(html, /class="color-selector-close"[^>]*aria-label="Close color selector"/);
  assert.match(html, /data-game-color="#FFEC27" data-i="0">✓/);
  assert.doesNotMatch(html, /data-game-color="#1D2B53" data-i="0"/);
});

test('uses dark text on a box captured with light ink', () => {
  const game = new Game(2, [
    { name: 'Ada', color: '#ffec27' },
    { name: 'Linus', color: '#1d2b53' },
  ]);
  game.boxes = { '0-0': 0 };

  const html = renderGame(game, { sound: true, ambient: true });

  assert.match(html, /fill="#111111"[^>]*>AD<\/text>/);
});

test('renders an accessible, escaped celebration with either orientation', () => {
  assert.equal(renderCelebration(''), '');

  const html = renderCelebration('<Great streak!>');
  assert.match(html, /class="toast" role="status" aria-live="polite"/);
  assert.match(html, /class="toast-message bottom"/);
  assert.match(html, /&lt;Great streak!&gt;/);
  assert.doesNotMatch(html, /<Great streak!>/);
  assert.match(
    renderCelebration('Great streak!', { orientation: 'inverted' }),
    /toast-message top/,
  );
});

test('orients the streak message toward the scoring player', () => {
  const game = new Game(2, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);

  const settings = { sound: true, ambient: false };
  assert.doesNotMatch(renderGame(game, settings), /class="toast"/);
  assert.match(renderGame(game, settings, 'Great streak!', 0), /toast-message bottom/);
  assert.match(renderGame(game, settings, 'Great streak!', 1), /toast-message top/);
});

test('shows complementary, mirrored results and actions over the completed board', () => {
  setLocale('en');
  const game = new Game(2, [
    { name: '<Ada>', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);
  game.first = 0;
  game.turn = 0;
  game.edges = { 'h-0-0': 0, 'h-1-0': 1, 'v-0-0': 0, 'v-0-1': 0 };
  game.boxes = { '0-0': 0 };
  game.scores = [1, 0];
  game.done = true;
  game.moves = [
    { direction: 'h', row: 0, column: 0 },
    { direction: 'h', row: 1, column: 0 },
    { direction: 'v', row: 0, column: 0 },
    { direction: 'v', row: 0, column: 1 },
  ];

  const html = renderGameOver(game);

  assert.match(html, /aria-label="Final game board"/);
  assert.match(html, /<dialog id="game-result"/);
  assert.match(html, /class="result-face top"[^>]*data-result-side="1"/);
  assert.match(html, /class="result-face bottom"[^>]*data-result-side="0"/);
  assert.doesNotMatch(html, /--result-tilt|class="result-scores"/);
  assert.match(html, /You won!/);
  assert.match(html, /You lost/);
  assert.doesNotMatch(html, /class="result-player"/);
  assert.equal((html.match(/class="score">[01]<\/span>/g) ?? []).length, 2);
  assert.equal(html.match(/data-action="show-result"/g)?.length, 2);
  assert.equal(html.match(/data-action="view-final-board"/g)?.length, 2);
  assert.equal(html.match(/data-action="replay-open"/g)?.length, 2);
  assert.equal(html.match(/data-action="rematch"/g)?.length, 2);
  assert.equal(html.match(/data-action="menu"/g)?.length, 2);
  assert.doesNotMatch(html, /<Ada>/);
  assert.doesNotMatch(html, /data-edge=/);
  assert.doesNotMatch(html, /data-action="open-game-options"/);
});

test('shows a draw from both player orientations in Spanish', () => {
  setLocale('es');
  const game = new Game(2, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);
  game.scores = [1, 1];
  game.done = true;

  const html = renderGameOver(game);

  assert.equal(html.match(/¡Empate!/g)?.length, 2);
  assert.doesNotMatch(html, /Tu puntuación|Puntuación de /);
  assert.equal(html.match(/class="score">1<\/span>/g)?.length, 2);
  assert.equal(html.match(/Ver tablero final/g)?.length, 2);
  assert.equal(html.match(/Revancha/g)?.length, 2);
  assert.equal(html.match(/>Menú</g)?.length, 2);

  setLocale('en');
});
