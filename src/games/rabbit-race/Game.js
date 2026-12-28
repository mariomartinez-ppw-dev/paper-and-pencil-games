import {
  distancesFrom,
  fixedBushes,
  goals,
  isPoint,
  neighbors,
  pointCount,
  starts,
  validBoard,
} from './board.js';

import { defaultDifficulty, validDifficulty } from './difficulty.js';

export const bushAllowance = 2;
export const defaultDrawBushes = true;

export function createGame(
  first = 0,
  bushes = fixedBushes,
  difficulty = defaultDifficulty,
  drawBushes = defaultDrawBushes,
) {
  return {
    first,
    difficulty,
    drawBushes,
    goalRule: 'exact',
    initialBushes: [...bushes],
    bushes: [...bushes],
    bushesLeft: [bushAllowance, bushAllowance],
    bushOwners: {},
    preview: null,
    bushNotice: null,
    turn: first,
    phase: 'roll',
    rolls: [0, 0],
    remaining: 0,
    positions: [...starts],
    paths: [[], []],
    done: false,
    winner: null,
    actions: [],
  };
}

export function availableMoves(game) {
  return game.phase === 'move' ? neighbors(game.positions[game.turn], game.bushes) : [];
}

export function roll(game, value) {
  if (game.phase !== 'roll' || !Number.isInteger(value) || value < 1 || value > 6) return game;
  const rolls = [...game.rolls];
  rolls[game.turn] = value;
  return {
    ...game,
    rolls,
    remaining: value,
    phase: value === 1 && game.drawBushes && game.bushesLeft[game.turn] > 0 ? 'choose' : 'move',
    actions: [...game.actions, { type: 'roll', value }],
  };
}

export function move(game, point) {
  if (!availableMoves(game).includes(point)) return game;
  const { turn } = game;
  const positions = [...game.positions];
  positions[turn] = point;
  const reachedEarly = game.goalRule === 'early' && point === goals[turn];
  const remaining = reachedEarly ? 0 : game.remaining - 1;
  const paths = [...game.paths];
  paths[turn] = [
    ...paths[turn],
    { from: game.positions[turn], to: point, turnStart: game.remaining === game.rolls[turn] },
  ];
  return {
    ...game,
    positions,
    paths,
    remaining,
    phase: remaining ? 'move' : 'handover',
    actions: [...game.actions, { type: 'move', point }],
  };
}

export function chooseAction(game, action) {
  if (game.phase !== 'choose' || !['move', 'bush'].includes(action)) return game;
  return { ...game, phase: action, actions: [...game.actions, { type: 'choose', action }] };
}

export function backToChoice(game) {
  if (game.phase !== 'bush') return game;
  return {
    ...game,
    phase: 'choose',
    preview: null,
    bushNotice: null,
    actions: [...game.actions, { type: 'back' }],
  };
}

export function bushPlacement(game, point) {
  if (
    !isPoint(point) ||
    game.bushes.includes(point) ||
    game.positions.includes(point) ||
    goals.includes(point)
  ) {
    return 'occupied';
  }
  const bushes = [...game.bushes, point];
  // A single connected component also guarantees each rabbit can reach its carrot.
  return distancesFrom(goals[0], bushes).size === pointCount - bushes.length ? 'ok' : 'blocked';
}

export function previewBush(game, point) {
  if (game.phase !== 'bush' || !isPoint(point)) return game;
  const placement = bushPlacement(game, point);
  return {
    ...game,
    preview: placement === 'ok' ? point : null,
    bushNotice: placement === 'ok' ? null : placement,
  };
}

export function confirmBush(game) {
  if (game.phase !== 'bush' || game.bushesLeft[game.turn] < 1 || game.preview === null) return game;
  const point = game.preview;
  const placement = bushPlacement(game, point);
  if (placement !== 'ok') return previewBush(game, point);

  const bushesLeft = [...game.bushesLeft];
  bushesLeft[game.turn]--;
  return {
    ...game,
    bushes: [...game.bushes, point],
    bushOwners: { ...game.bushOwners, [point]: game.turn },
    bushesLeft,
    preview: null,
    bushNotice: null,
    phase: 'handover',
    remaining: 0,
    actions: [...game.actions, { type: 'bush', point }],
  };
}

export function endTurn(game) {
  if (game.phase !== 'handover') return game;
  const { turn, first, lastTurn } = game;
  const reached = game.actions.at(-1)?.type === 'move' && game.positions[turn] === goals[turn];
  const done = game.legacyGoal ? lastTurn || (reached && turn !== first) : reached;
  const winner = lastTurn ? (reached ? null : first) : done ? turn : null;
  return {
    ...game,
    phase: done ? 'finished' : 'roll',
    turn: done ? turn : 1 - turn,
    ...(game.legacyGoal ? { lastTurn: !done && reached } : {}),
    done,
    winner,
    actions: [...game.actions, { type: 'end' }],
  };
}

export function restoreGame(saved) {
  const initialBushes = saved?.initialBushes ?? saved?.bushes;
  if (
    !saved ||
    ![0, 1].includes(saved.first) ||
    !Array.isArray(saved.actions) ||
    (saved.difficulty !== undefined && !validDifficulty(saved.difficulty)) ||
    (saved.drawBushes !== undefined && typeof saved.drawBushes !== 'boolean') ||
    (saved.goalRule !== undefined && !['exact', 'early'].includes(saved.goalRule)) ||
    !validBoard(initialBushes)
  )
    return null;

  // Older matches did not offer the bush choice on a 1.
  let game = createGame(saved.first, initialBushes, saved.difficulty, saved.drawBushes ?? false);
  const legacy = saved.legacyGoal === true || Object.hasOwn(saved, 'lastTurn');
  if (legacy) game = { ...game, legacyGoal: true, lastTurn: false };
  // Only finished games and their replays keep the previous early-win rule.
  if (!legacy && saved.done && saved.goalRule !== 'exact') game.goalRule = 'early';
  let firstExactArrival;
  for (const [index, action] of saved.actions.entries()) {
    let next = game;
    if (action?.type === 'roll') next = roll(game, action.value);
    if (action?.type === 'move') next = move(game, action.point);
    if (action?.type === 'end') next = endTurn(game);
    if (action?.type === 'choose') next = chooseAction(game, action.action);
    if (action?.type === 'back') next = backToChoice(game);
    if (action?.type === 'bush') {
      const selected = previewBush(game, action.point);
      if (selected.preview === null) return null;
      next = confirmBush(selected);
      if (next === selected) return null;
    }
    if (next === game) return null;
    if (
      legacy &&
      action.type === 'move' &&
      next.remaining === 0 &&
      action.point === goals[game.turn]
    ) {
      firstExactArrival ??= index + 1;
    }
    game = next;
  }
  if (game.phase === 'bush' && saved.preview != null) {
    game = previewBush(game, saved.preview);
    if (game.preview === null) return null;
  }
  // Keep historical results and their replay frames. Resume live games under the new rule.
  if (legacy && !saved.done && !game.done) {
    if (firstExactArrival !== undefined) {
      return restoreGame({
        first: saved.first,
        initialBushes,
        difficulty: saved.difficulty,
        drawBushes: saved.drawBushes,
        actions: saved.actions.slice(0, firstExactArrival),
      });
    }
    delete game.legacyGoal;
    delete game.lastTurn;
  }
  return game;
}
