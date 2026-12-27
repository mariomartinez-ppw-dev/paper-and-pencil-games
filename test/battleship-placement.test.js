import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  createGame,
  fire,
  placeFleet,
  restoreGame,
} from '../src/games/battleship/Game.js';
import { renderGameOptions } from '../src/game/view.js';
import { renderBattleshipBattle } from '../src/games/battleship/battle-view.js';
import {
  battleshipDialogOptions,
  renderBattleshipMenu,
  renderBattleshipPlayerDetails,
  renderBattleshipPlayers,
  renderBattleshipRules,
} from '../src/games/battleship/menu-view.js';
import { renderBattleshipPlacement } from '../src/games/battleship/placement-view.js';
import { blockedPlacementCells, previewDraftShip } from '../src/games/battleship/placement.js';
import { createBattleshipSession } from '../src/games/battleship/session.js';
import { normalizeStore } from '../src/state/app-store.js';
import { exportStore, parseImport } from '../src/state/data-transfer.js';
import { routeFromHash } from '../src/router.js';

const fleet = [
  { id: 'cruiser', cells: [0, 1, 2] },
  { id: 'destroyer', cells: [12, 13] },
  { id: 'patrolBoat', cells: [24, 25] },
];

test('distinguishes untouched and edited fleets for restart across reloads', () => {
  const game = createGame({ size: 6, salvo: true, peek: false });
  let savedDraft;
  const save = (_state, draft) => {
    savedDraft = draft;
  };
  let session = createBattleshipSession(game, save, { random: () => 0 });
  session.view();
  assert.equal(session.hasPlacementProgress, false);
  assert.equal(savedDraft.changed, false);
  session.place('random');
  assert.equal(session.hasPlacementProgress, true);
  assert.equal(savedDraft.changed, true);

  const stored = normalizeStore({
    games: { battleship: { active: game, draft: savedDraft } },
  }).games.battleship;
  session = createBattleshipSession(stored.active, save, { savedDraft: stored.draft });
  assert.equal(session.hasPlacementProgress, true);
  const before = session.view();
  const concealed = renderBattleshipPlacement(before, { concealed: true });
  assert.match(concealed, /data-battleship="reveal"/);
  assert.doesNotMatch(concealed, /data-ship=|data-placement-ship=|data-value=/);
  assert.deepEqual(session.view(), before);
  session.start();
  assert.equal(session.hasPlacementProgress, false);
  assert.equal(session.view().player, 0);
});

test('draft movement clamps the whole ship to the board and marks conflicts', () => {
  const moved = previewDraftShip(6, fleet, 'cruiser', { row: 0, column: 3 });
  assert.equal(moved.valid, true);
  assert.deepEqual(moved.ship.cells, [3, 4, 5]);
  const rotated = previewDraftShip(6, [moved.ship, ...fleet.slice(1)], 'cruiser', {
    rotateAround: 3,
  });
  assert.equal(rotated.valid, true);
  assert.deepEqual(rotated.ship.cells, [3, 9, 15]);
  const edge = previewDraftShip(6, fleet, 'cruiser', { row: -1, column: 7 });
  assert.equal(edge.valid, true);
  assert.deepEqual(edge.ship.cells, [3, 4, 5]);
  assert.deepEqual(edge.conflicts, []);
  const bottom = previewDraftShip(6, [rotated.ship, ...fleet.slice(1)], 'cruiser', {
    row: 7,
    column: 7,
  });
  assert.equal(bottom.valid, true);
  assert.deepEqual(bottom.ship.cells, [23, 29, 35]);
  const touching = previewDraftShip(6, fleet, 'cruiser', { row: 1, column: 2 });
  assert.equal(touching.valid, false);
  assert.deepEqual(touching.conflicts, [8, 13]);
  assert.deepEqual(fleet[0].cells, [0, 1, 2]);
});

test('rotating a selected ship uses the tapped square as pivot and shifts at the edge', () => {
  const start = [{ id: 'cruiser', cells: [15, 16, 17] }, ...fleet.slice(1)];
  const game = createGame({ size: 6 });
  const session = createBattleshipSession(game, () => {}, {
    savedDraft: { player: 0, fleet: start },
  });
  session.place('edit');
  session.place('cell', '16');
  assert.deepEqual(session.view().fleet[0].cells, [15, 16, 17]);
  session.place('cell', '16');
  assert.deepEqual(session.view().fleet[0].cells, [10, 16, 22]);
  session.place('cell', '16');
  assert.deepEqual(session.view().fleet[0].cells, [15, 16, 17]);

  const top = previewDraftShip(6, [fleet[0]], 'cruiser', { rotateAround: 2 });
  assert.equal(top.valid, true);
  assert.deepEqual(top.ship.cells, [2, 8, 14]);
  const blocked = blockedPlacementCells(6, fleet, 'cruiser');
  assert.ok(blocked.includes(8) && blocked.includes(20));
  assert.ok(!blocked.includes(0) && !blocked.includes(11));
});

test('the Rotate button keeps the starting square when both orientations fit', () => {
  const start = [
    { id: 'cruiser', cells: [3, 4, 5] },
    { id: 'destroyer', cells: [0, 1] },
    { id: 'patrolBoat', cells: [24, 25] },
  ];
  const session = createBattleshipSession(createGame({ size: 6 }), () => {}, {
    savedDraft: { player: 0, fleet: start },
  });
  session.place('edit');
  session.place('cell', '4');
  session.place('rotate');
  assert.deepEqual(session.view().fleet[0].cells, [3, 9, 15]);
  session.place('rotate');
  assert.deepEqual(session.view().fleet, start);
  assert.equal(session.view().preview, null);
  session.place('ready');
  assert.deepEqual(session.view(), { stage: 'pass' });
});

test('Ready gates P2 behind a handoff that contains no fleet, including after restore', () => {
  let saved = createGame({ size: 6 });
  const save = (state) => {
    saved = state;
  };
  let flow = createBattleshipSession(saved, save, { random: () => 0 });
  assert.equal(flow.view().player, 0);
  assert.equal(flow.view().fleet.length, 3);
  flow.place('edit');
  assert.equal(flow.view().selected, null);
  flow.place('ship', 'cruiser');
  assert.equal(flow.view().selected, 'cruiser');
  const other = flow.view().fleet.find(({ id }) => id !== 'cruiser').cells[0];
  flow.place('move', { row: Math.floor(other / 6), column: other % 6 });
  assert.equal(flow.view().preview.valid, false);
  flow.place('ready');
  assert.equal(saved.boards[0].fleet, null);

  flow.place('ship', 'cruiser');
  flow.place('ready');
  assert.deepEqual(flow.view(), { stage: 'pass' });
  const handoff = renderBattleshipPlacement(flow.view());
  assert.doesNotMatch(handoff, /battleship-board|data-ship=|grid-area/);
  const firstFleet = saved.boards[0].fleet;

  saved = restoreGame(JSON.parse(JSON.stringify(saved)));
  flow = createBattleshipSession(saved, save, { random: () => 0.8 });
  assert.deepEqual(flow.view(), { stage: 'pass' });
  flow.place('pass');
  assert.equal(flow.view().player, 1);
  assert.notDeepEqual(flow.view().fleet, firstFleet);
  flow.leave();
  assert.deepEqual(flow.view(), { stage: 'pass' });
  flow.place('pass');
  flow.place('ready');
  assert.equal(saved.phase, 'battle');
  assert.equal(saved.turn, 0);
  assert.deepEqual(saved.boards[0].fleet, firstFleet);
  assert.equal(flow.view().stage, 'battle');
  assert.deepEqual(
    flow.view().boards.map(({ revealedShips }) => revealedShips),
    [[], []],
  );
});

test('Battleship placement survives export and import and malformed fleets are rejected', () => {
  const store = normalizeStore();
  const flow = createBattleshipSession(null, (state) => {
    store.games.battleship.active = state;
  });
  flow.start();
  flow.place('ready');
  const imported = parseImport(exportStore(store));
  assert.deepEqual(imported.games.battleship.active, store.games.battleship.active);
  store.games.battleship.active.boards[0].fleet[0].cells[0] = -1;
  assert.equal(parseImport(exportStore(store)), null);
});

test('next game options round trip independently of a match already in progress', () => {
  const continuing = createGame({ size: 8 });
  const options = { size: 10, salvo: true, peek: false };
  const store = normalizeStore({ games: { battleship: { active: continuing, options } } });
  store.settings.battleshipMoveSound = false;
  const imported = parseImport(exportStore(store));
  assert.deepEqual(imported.games.battleship, {
    active: continuing,
    options,
    draft: null,
    history: [],
  });
  assert.equal(imported.settings.battleshipMoveSound, false);

  const oldStore = JSON.parse(exportStore(store));
  delete oldStore.games.battleship.options;
  delete oldStore.settings.battleshipMoveSound;
  assert.deepEqual(
    parseImport(JSON.stringify(oldStore)).games.battleship.options,
    continuing.options,
  );
  assert.equal(parseImport(JSON.stringify(oldStore)).settings.battleshipMoveSound, true);
  oldStore.games.battleship.options = { ...options, size: 9 };
  assert.equal(parseImport(JSON.stringify(oldStore)), null);

  const flow = createBattleshipSession(continuing, (state) => {
    store.games.battleship.active = state;
  });
  assert.equal(flow.view().size, 8);
  flow.start(options);
  assert.equal(flow.view().size, 10);
  assert.deepEqual(store.games.battleship.active.options, options);
});

test('new battles use configured shot counts and Peek and show their own read-only rules', () => {
  for (const enabled of [false, true]) {
    const store = normalizeStore({
      games: { battleship: { options: { size: 6, salvo: enabled, peek: enabled } } },
    }).games.battleship;
    const session = createBattleshipSession(null, (active) => {
      store.active = active;
    });
    session.start(store.options);
    session.place('ready');
    session.place('pass');
    session.place('ready');

    const battle = session.view();
    const turnText = enabled ? /Shots left: 3/ : /Your turn/;
    assert.match(renderBattleshipBattle(battle), turnText);
    assert.equal(renderBattleshipBattle(battle).includes('data-battleship-peek='), enabled);
    assert.equal(battle.shotsRemaining, enabled ? 3 : 1);
    assert.ok(session.fire(0, 0));
    assert.equal(session.view().turn, enabled ? 0 : 1);
    if (enabled) {
      assert.match(renderBattleshipBattle(session.view()), /Shots left: 2/);
    }

    store.options.size = 8;
    store.options.salvo = !enabled;
    store.options.peek = !enabled;
    const dialog = renderGameOptions({}, battleshipDialogOptions(session.view().options));
    const suffix = enabled ? ' · Salvo · Peek' : '';
    assert.ok(dialog.includes(`This game: 6 × 6${suffix}</p>`));
    assert.doesNotMatch(dialog, /data-battleship-option|Next game|id="game-options-sound"/);
    assert.match(dialog, /Resume game[\s\S]*This game:[\s\S]*Shot sounds[\s\S]*Exit to menu/);
  }
});

test('valid draft edits survive storage for both players without exposing the handoff', () => {
  const store = normalizeStore({ games: { battleship: { active: createGame({ size: 6 }) } } });
  const saved = store.games.battleship;
  const save = (active, draft) => Object.assign(saved, { active, draft });
  const resume = () => {
    const entry = parseImport(exportStore(store)).games.battleship;
    return createBattleshipSession(entry.active, save, { savedDraft: entry.draft });
  };

  for (const player of [0, 1]) {
    saved.draft = { player, fleet };
    let session = resume();
    if (player === 1) {
      assert.deepEqual(session.view(), { stage: 'pass' });
      session.place('pass');
    }
    session.place('edit');
    session.place('cell', '0');
    session.place('move', { row: 0, column: 3 });
    session.place('rotate');
    session.place('move', { row: 2, column: 1 });
    assert.equal(session.view().preview.valid, false);
    assert.equal(saved.active.boards[player].fleet, null);
    assert.deepEqual(saved.draft.fleet[0].cells, [3, 9, 15]);

    session = resume();
    if (player === 1) {
      assert.deepEqual(session.view(), { stage: 'pass' });
      session.place('pass');
    }
    assert.deepEqual(session.view().fleet[0].cells, [3, 9, 15]);
    assert.equal(session.view().preview, null);
    session.place('ready');
    assert.equal(saved.draft, null);
    assert.deepEqual(saved.active.boards[player].fleet[0].cells, [3, 9, 15]);
  }
  assert.equal(saved.active.phase, 'battle');
});

test('Battleship menu links to its illustrated rules and renders the saved options', () => {
  const options = { size: 6, salvo: true, peek: false };
  const menu = renderBattleshipMenu(false, {}, options);
  assert.match(menu, /<h1>Sea Battle<\/h1>/);
  assert.match(menu, /data-action="battleship-rules"/);
  assert.match(
    menu,
    /data-action="battleship-new"[^>]*>New game<\/button>\s*<button[^>]*data-action="open-game-options"[\s\S]*data-action="battleship-players"/,
  );
  assert.match(menu, /id="battleship-size-label">Board size</);
  assert.match(menu, /role="radiogroup" aria-labelledby="battleship-size-label"/);
  assert.equal((menu.match(/type="radio" name="battleship-board-size"/g) ?? []).length, 3);
  assert.match(
    menu,
    /value="6" aria-label="6 by 6, 3 ships each: 3, 2 and 2 squares long" checked/,
  );
  assert.match(
    menu,
    /value="10" aria-label="10 by 10, 5 ships each: 5, 4, 3, 3 and 2 squares long"/,
  );
  assert.equal((menu.match(/<svg class="battleship-profile"/g) ?? []).length, 3);
  assert.match(menu, /class="battleship-option-note">3 ships each</);
  assert.match(
    menu,
    /data-battleship-option="salvo" aria-pressed="true" aria-describedby="battleship-salvo-help">Salvo: On</,
  );
  assert.match(menu, /One shot per ship still afloat\./);
  assert.match(
    menu,
    /data-battleship-option="peek" aria-pressed="false" aria-describedby="battleship-peek-help">Peek: Off</,
  );
  assert.match(menu, /id="battleship-peek-help">Hold to see your fleet\.<\/p>/);
  assert.match(
    menu,
    /<section[^>]*aria-labelledby="game-options-next">\s*<h3 id="game-options-next">Next game<\/h3>[\s\S]*<h3 id="game-options-sound">Sound<\/h3>[\s\S]*Exit to menu<\/button>/,
  );
  assert.doesNotMatch(menu, /Resume game|View result/);
  assert.match(renderBattleshipMenu(true, {}, options), /battleship-resume">Resume game/);
  assert.equal(routeFromHash('#/games/battleship/how-to-play').name, 'battleship-rules');
  const rules = renderBattleshipRules();
  assert.equal((rules.match(/class="rules-step"/g) ?? []).length, 4);
  assert.match(rules, /<h2[^>]*>How to play<\/h2>/);
  assert.match(rules, /Find and sink the hidden fleet!/);
  assert.match(rules, /Hide your fleet/);
  assert.match(
    rules,
    /Place your ships while your rival looks away\. Hold Peek to see them later\./,
  );
  assert.match(rules, /Slide to adjust, lift to fire\. You get one shot per turn\./);
  assert.match(rules, /Miss, hit, sink<\/h3>/);
  assert.match(rules, /A dot is a miss\. An X is a hit\. Hit every square of a ship to sink it\./);
  assert.match(rules, /Sink your rival's whole fleet\u00a0first\./);
  assert.match(rules, /data-action="battleship-menu">Back<\/button>/);
  const steps = [...rules.matchAll(/<article class="rules-step">([\s\S]*?)<\/article>/g)].map(
    ([, step]) => step,
  );
  for (const step of steps) {
    assert.match(step, /class="rules-illustration" aria-hidden="true"/);
    assert.match(step, /class="battleship-grid"[^>]*viewBox="0 0 4 3"/);
    assert.equal((step.match(/class="battleship-cell"/g) ?? []).length, 12);
  }
  const [hide, aim, hit, win] = steps;
  assert.equal((hide.match(/class="battleship-profile"/g) ?? []).length, 2);
  assert.doesNotMatch(hide, /battleship-sunk-line|battleship-hit/);
  assert.equal((aim.match(/data-aim-mark="guide"/g) ?? []).length, 2);
  assert.equal((aim.match(/data-aim-mark="target"/g) ?? []).length, 1);
  assert.equal((hit.match(/class="battleship-hit"/g) ?? []).length, 4);
  assert.match(hit, /class="battleship-miss"/);
  assert.match(hit, /class="battleship-sunk-line"/);
  assert.equal((win.match(/class="battleship-sunk-line"/g) ?? []).length, 2);
  assert.equal((win.match(/class="battleship-hit"/g) ?? []).length, 5);
  const salvoRules = renderBattleshipRules(options);
  assert.match(salvoRules, /You get one shot per ship still afloat\./);
  assert.doesNotMatch(salvoRules, /Hold Peek|one shot per turn/);
});

test('Sea Battle scores survive export and show the opponent, outcome, board and variant', () => {
  const history = [
    { date: '2026-08-03T12:00:00Z', winner: 0, size: 6, salvo: false },
    { date: '2026-08-04T12:00:00Z', winner: 1, size: 10, salvo: true },
  ];
  const store = normalizeStore({ games: { battleship: { history } } });
  const imported = parseImport(exportStore(store));
  assert.deepEqual(imported.games.battleship.history, history);

  const summary = renderBattleshipPlayers(history);
  assert.match(
    summary,
    /data-battleship-player="player-1">Player 1<br><small>1 win · 2 games · 50% win rate/,
  );
  const details = renderBattleshipPlayerDetails(history, 'player-1');
  assert.match(details, /Player 2 · Loss<br><small>[\d/]+ · 10 × 10 · Salvo<\/small>/);
  assert.match(details, /Player 2 · Win<br><small>[\d/]+ · 6 × 6<\/small>/);
  assert.equal(routeFromHash('#/games/battleship/players/player-1').playerId, 'player-1');

  store.games.battleship.history[0] = { ...history[0], size: 9 };
  assert.equal(parseImport(exportStore(store)), null);
});

test('a legacy finished Sea Battle imports as a single result with an unknown date', () => {
  const fleet = [
    { id: 'cruiser', cells: [0, 1, 2] },
    { id: 'destroyer', cells: [12, 13] },
    { id: 'patrolBoat', cells: [24, 25] },
  ];
  let active = createGame({ size: 6 });
  for (const player of [0, 1]) active = applyAction(active, placeFleet(player, fleet)).state;
  const targets = fleet.flatMap(({ cells }) => cells);
  for (const [index, cell] of targets.entries()) {
    active = applyAction(active, fire(0, cell)).state;
    if (active.phase === 'battle') active = applyAction(active, fire(1, 28 + index)).state;
  }
  const store = normalizeStore({ games: { battleship: { active } } });
  const history = [{ date: null, winner: 0, size: 6, salvo: false }];
  assert.deepEqual(store.games.battleship.history, history);
  assert.deepEqual(normalizeStore(store).games.battleship.history, history);
  assert.match(renderBattleshipPlayerDetails(history, 'player-1'), /Date unavailable/);
});
