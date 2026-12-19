import { battleshipSizes, isCell, validateFleet } from './fleet.js';

/** @typedef {import('./fleet.js').Ship} Ship */
/** @typedef {0 | 1} Player */
/** @typedef {{size: 6 | 8 | 10, salvo: boolean, peek: boolean}} Options */
/** @typedef {{type: 'placeFleet', player: Player, ships: Ship[]} | {type: 'fire', player: Player, cell: number}} Action */
/** @typedef {{player: Player, cell: number} & ({result: 'miss' | 'hit'} | {result: 'sunk', shipId: string})} Shot */
/** @typedef {{fleet: Ship[] | null, shots: Shot[]}} Board */
/** @typedef {{options: Options, phase: 'placement' | 'battle' | 'finished', boards: [Board, Board], turn: Player | null, shotsRemaining: number, winner: Player | null}} State */

export const defaultOptions = Object.freeze({ size: 8, salvo: false, peek: true });

export function validOptions(value) {
  return (
    battleshipSizes.includes(value?.size) &&
    typeof value.salvo === 'boolean' &&
    typeof value.peek === 'boolean'
  );
}

/** @param {Partial<Options>} options @returns {State} */
export function createGame({
  size = defaultOptions.size,
  salvo = defaultOptions.salvo,
  peek = defaultOptions.peek,
} = {}) {
  if (!battleshipSizes.includes(size)) throw new RangeError('Unsupported Battleship board size');
  if (typeof salvo !== 'boolean' || typeof peek !== 'boolean') {
    throw new TypeError('Battleship options salvo and peek must be boolean');
  }
  return {
    options: { size, salvo, peek },
    phase: 'placement',
    boards: [
      { fleet: null, shots: [] },
      { fleet: null, shots: [] },
    ],
    turn: null,
    shotsRemaining: 0,
    winner: null,
  };
}

/** @returns {Action} */
export function placeFleet(player, ships) {
  return { type: 'placeFleet', player, ships };
}

/** @returns {Action} */
export function fire(player, cell) {
  return { type: 'fire', player, cell };
}

export function restoreGame(value) {
  return readBattle(value)?.state ?? null;
}

export function readBattle(value) {
  if (!validOptions(value?.options) || !Array.isArray(value.boards) || value.boards.length !== 2) {
    return null;
  }

  let state = createGame(value.options);
  for (const player of [0, 1]) {
    const board = value.boards[player];
    if (!Array.isArray(board?.shots) || board.shots.length > state.options.size ** 2) return null;
    if (board.fleet === null) continue;
    const placed = applyAction(state, placeFleet(player, board.fleet));
    if (!placed) return null;
    state = placed.state;
  }

  // Each board stores incoming shots in order. The turn identifies which board to read next.
  const initial = state;
  const moves = [];
  const offsets = [0, 0];
  while (state.phase === 'battle') {
    const target = 1 - state.turn;
    const shots = value.boards[target].shots;
    if (offsets[target] === shots.length) break;
    const saved = shots[offsets[target]++];
    const move = applyAction(state, fire(saved?.player, saved?.cell));
    if (!move || move.shot.result !== saved.result || move.shot.shipId !== saved.shipId)
      return null;
    moves.push(move.shot);
    state = move.state;
  }
  if (value.boards.some((board, index) => board.shots.length !== offsets[index])) return null;
  return state.phase === value.phase &&
    state.turn === value.turn &&
    state.shotsRemaining === value.shotsRemaining &&
    state.winner === value.winner
    ? { initial, moves, state }
    : null;
}

export function copyShip({ id, cells }) {
  return { id, cells: cells.slice() };
}

export function sunkIds(board) {
  return new Set(board.shots.filter(({ result }) => result === 'sunk').map(({ shipId }) => shipId));
}

function shotAllowance(state, player) {
  if (!state.options.salvo) return 1;
  const board = state.boards[player];
  return board.fleet.length - sunkIds(board).size;
}

function withBoard(state, player, board) {
  const boards = state.boards.slice();
  boards[player] = board;
  return { ...state, boards };
}

/**
 * Invalid actions return null. Accepted actions leave the previous state intact.
 * A shot event has the same public information as the corresponding recorded shot.
 * @param {State} state
 * @param {Action} action
 * @returns {{state: State, shot: Shot | null} | null}
 */
export function applyAction(state, action) {
  const player = action?.player;
  if (player !== 0 && player !== 1) return null;

  if (action.type === 'placeFleet') {
    const board = state.boards[player];
    if (state.phase !== 'placement' || board.fleet) return null;
    if (!validateFleet(state.options.size, action.ships)) return null;

    const next = withBoard(state, player, { ...board, fleet: action.ships.map(copyShip) });
    if (next.boards.every(({ fleet }) => fleet)) {
      next.phase = 'battle';
      next.turn = 0;
      next.shotsRemaining = shotAllowance(next, 0);
    }
    return { state: next, shot: null };
  }

  if (action.type !== 'fire' || state.phase !== 'battle' || player !== state.turn) return null;
  const { cell } = action;
  if (!isCell(state.options.size, cell)) return null;

  const rival = 1 - player;
  const target = state.boards[rival];
  const firedCells = new Set(target.shots.map((shot) => shot.cell));
  if (firedCells.has(cell)) return null;
  firedCells.add(cell);

  const ship = target.fleet.find(({ cells }) => cells.includes(cell));
  const shot = { player, cell, result: ship ? 'hit' : 'miss' };
  if (ship?.cells.every((shipCell) => firedCells.has(shipCell))) {
    shot.result = 'sunk';
    shot.shipId = ship.id;
  }

  const nextTarget = { ...target, shots: [...target.shots, shot] };
  const next = withBoard(state, rival, nextTarget);
  next.shotsRemaining--;
  if (shot.result === 'sunk' && sunkIds(nextTarget).size === target.fleet.length) {
    next.phase = 'finished';
    next.winner = player;
    next.turn = null;
    next.shotsRemaining = 0;
  } else if (next.shotsRemaining === 0) {
    next.turn = rival;
    next.shotsRemaining = shotAllowance(next, rival);
  }
  return { state: next, shot: { ...shot } };
}
