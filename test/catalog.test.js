import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderCatalog } from '../src/screens/catalog.js';
import { renderGameMenu } from '../src/screens/menu.js';
import { activeGamesFor, battleshipProgress } from '../src/state/game-navigation.js';

test('renders all available games without progress labels', () => {
  setLocale('en');
  const html = renderCatalog(() => 0.5);

  assert.match(html, /Paper &amp; Pencil Games/);
  assert.doesNotMatch(html, /<p class="note">|Pick a game\. Share the pencil\./);
  assert.match(html, /data-game="dots-and-boxes"/);
  assert.match(html, /Close boxes to claim them/);
  assert.doesNotMatch(html, />In progress</);
  assert.match(html, /Tic-Tac-Toe/);
  assert.match(html, /data-game="tic-tac-toe"/);
  assert.match(html, /data-game="hex"/);
  assert.match(html, /Join opposite sides/);
  assert.match(html, /data-game="sprouts"/);
  assert.match(html, /Connect dots without crossing/);
  assert.match(html, /data-game="hangman"/);
  assert.match(html, /data-game="battleship"/);
  assert.match(html, /data-game="paper-soccer"/);
  assert.match(html, /data-game="racetrack"/);
  assert.match(html, /Four in a Row/);
  assert.match(html, /Land exactly on your carrot/);
  assert.match(html, /Drop marks to line up four/);
  assert.equal((html.match(/class="game-icon"/g) ?? []).length, 10);
  assert.doesNotMatch(html, /game-card-continue/);
  assert.doesNotMatch(html, /Coming soon/);
  assert.match(html, /data-action="settings" aria-label="Settings"/);
  assert.doesNotMatch(html, /data-action="credits"/);
});

test('localizes catalog descriptions without a tagline', () => {
  setLocale('es');
  const html = renderCatalog(() => 0.5);

  assert.doesNotMatch(html, /<p class="note">|Elige un juego\. Comparte el lápiz\./);
  assert.match(html, /Cierra cuadros para ganarlos/);
  assert.match(html, /Alinea tres marcas/);
  assert.match(html, /Cuatro en línea/);
  assert.match(html, /Une lados opuestos/);
  assert.match(html, /Conecta puntos sin cruzar/);
  assert.match(html, /Adivina antes de completar el dibujo/);
  assert.doesNotMatch(html, />En curso</);
  assert.doesNotMatch(html, /Próximamente/);

  setLocale('en');
});

test('shows a direct resume action and labels only for the active games', () => {
  setLocale('en');
  const html = renderCatalog(() => 0.5, {
    activeGames: new Map([
      ['hex', { turn: 1, players: [{ name: 'A' }, { name: '<B>' }] }],
      ['tic-tac-toe', { turn: 0 }],
    ]),
    recentId: 'hex',
  });

  assert.match(html, /game-card-continue" data-action="hex-resume" data-game="hex"/);
  assert.ok(html.indexOf('Continue · Hex') < html.indexOf('data-action="open-game"'));
  assert.match(html, /&lt;B&gt; to play/);
  const labels = [
    ...html.matchAll(
      /data-action="open-game" data-game="([^"]+)"[^]*?<span class="game-card-progress">([^<]*)/g,
    ),
  ];
  assert.equal(labels.length, 10);
  assert.equal(labels.at(-1)[1], 'rabbit-race');
  assert.deepEqual(
    labels.filter(([, , label]) => label).map(([, id, label]) => [id, label]),
    [
      ['tic-tac-toe', 'In progress'],
      ['hex', 'In progress'],
    ],
  );
  assert.doesNotMatch(html, /game-progress-dot/);
});

test('Sea Battle uses the saved match roster in the catalog and the game menu', () => {
  setLocale('en');
  const battleship = {
    active: { phase: 'battle', turn: 1 },
    players: [{ name: 'Ana' }, { name: 'Luis & Co.' }],
    last: [{ name: 'Other player' }, { name: 'Another player' }],
  };
  const activeGames = activeGamesFor({ games: { battleship } });
  const catalog = renderCatalog(() => 0.5, { activeGames, recentId: 'battleship' });
  const menu = renderGameMenu('battleship', battleshipProgress(battleship));

  assert.match(catalog, /Luis &amp; Co\. to play/);
  assert.match(menu, /Luis &amp; Co\. to play/);
  assert.equal(battleship.active.players, undefined);
});
