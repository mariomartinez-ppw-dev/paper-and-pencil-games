import { copyShip, sunkIds } from './Game.js';
import { fleetSpec } from './fleet.js';

function matchStatus(state) {
  const { options, phase, turn, shotsRemaining, winner } = state;
  return { options: { ...options }, phase, turn, shotsRemaining, winner };
}

function boardView(board, spec, revealFleet) {
  const sunk = sunkIds(board);
  return {
    ready: board.fleet !== null,
    fleet: spec.map(({ id, length }) => ({ id, length, sunk: sunk.has(id) })),
    shots: board.shots.map((shot) => ({ ...shot })),
    revealedShips: (board.fleet ?? [])
      .filter(({ id }) => revealFleet || sunk.has(id))
      .map(copyShip),
  };
}

/** @param {import('./Game.js').State} state */
export function publicView(state) {
  const spec = fleetSpec(state.options.size);
  return {
    ...matchStatus(state),
    boards: state.boards.map((board) => boardView(board, spec, state.phase === 'finished')),
  };
}

/** @param {import('./Game.js').State} state @param {import('./Game.js').Player} player */
export function viewFor(state, player) {
  if (player !== 0 && player !== 1) throw new RangeError('Unknown Battleship player');
  const spec = fleetSpec(state.options.size);
  return {
    ...matchStatus(state),
    player,
    ownBoard: boardView(state.boards[player], spec, true),
    opponentBoard: boardView(state.boards[1 - player], spec, false),
  };
}
