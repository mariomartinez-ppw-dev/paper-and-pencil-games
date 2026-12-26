import {
  difference,
  finishCrossing,
  finishDistance,
  samePoint,
  trackClearance,
} from './geometry.js';
import { copyValidTrack, notebookTrack } from './track.js';

const stopped = [0, 0];
const adjustments = [-1, 0, 1];

export function createGame(first = 0, source = notebookTrack) {
  const track = copyValidTrack(source === notebookTrack.id ? notebookTrack : source);
  if (!track) throw new RangeError('Invalid Racetrack track');
  return startGame(first, track);
}

function startGame(first, track) {
  return {
    trackId: track.id,
    track,
    first,
    turn: first,
    cars: track.starts.map((position) => ({
      position: [...position],
      velocity: stopped,
      laps: 0,
      finish: null,
    })),
    moves: [],
    done: false,
    winner: null,
  };
}

export function trackDestinations(position, velocity, clearPath) {
  return adjustments
    .flatMap((dy) =>
      adjustments.map((dx) => [position[0] + velocity[0] + dx, position[1] + velocity[1] + dy]),
    )
    .filter(
      (to) => !(samePoint(velocity, stopped) && samePoint(to, position)) && clearPath(position, to),
    );
}

export function legalMoves(game) {
  if (game.done) return [];
  const { track } = game;
  const { position, velocity } = game.cars[game.turn];
  const rival = game.cars[1 - game.turn].position;
  return trackDestinations(position, velocity, trackClearance(track)).filter(
    (to) => !samePoint(to, rival),
  );
}

function lapsAfterMove({ finish }, car, to) {
  // The finish line cuts across the entire annulus. Signed crossings count
  // complete circuits, including a deficit for any reverse crossings.
  return car.laps + finishCrossing(finish, car.position, to);
}

// This prediction is only for offered destinations. It considers the track,
// since the rival may move before the same car's next turn.
export function wouldCrashNextTurn(game, to) {
  const { track } = game;
  const car = game.cars[game.turn];
  return (
    lapsAfterMove(track, car, to) < 1 &&
    trackDestinations(to, difference(to, car.position), trackClearance(track)).length === 0
  );
}

function advance(game, to) {
  if (game.done) return null;
  const options = legalMoves(game);
  if (to === null ? options.length !== 0 : !options.some((point) => samePoint(point, to))) {
    return null;
  }

  const { turn } = game;
  const cars = game.cars.slice();
  const current = cars[turn];
  const from = current.position;
  const { track } = game;
  const laps = to === null ? current.laps : lapsAfterMove(track, current, to);
  const finish = laps >= 1 ? finishDistance(track.finish, to) : null;
  cars[turn] = {
    position: to ?? from,
    velocity: to ? difference(to, from) : stopped,
    laps,
    finish,
  };

  const rivalFinish = cars[1 - turn].finish;
  const done = rivalFinish !== null || (finish !== null && turn !== game.first);
  let winner = null;
  if (done && finish !== rivalFinish) {
    winner = rivalFinish === null || (finish !== null && finish > rivalFinish) ? turn : 1 - turn;
  }

  return {
    ...game,
    cars,
    turn: 1 - turn,
    moves: [...game.moves, { player: turn, from, to }],
    done,
    winner,
  };
}

export function playMove(game, destination) {
  if (!Array.isArray(destination) || destination.length !== 2) return null;
  return advance(game, destination);
}

export function crash(game) {
  return advance(game, null);
}

export function restoreGame(saved, limit = saved?.moves?.length) {
  if (!saved || ![0, 1].includes(saved.first) || !Array.isArray(saved.moves)) return null;
  const source = Object.hasOwn(saved, 'track')
    ? saved.track
    : saved.trackId === notebookTrack.id
      ? notebookTrack
      : null;
  const track = copyValidTrack(source);
  if (!track || track.id !== saved.trackId) return null;

  let game = startGame(saved.first, track);
  for (const move of saved.moves.slice(0, limit)) {
    if (move?.player !== game.turn) return null;
    game = move.to === null ? crash(game) : playMove(game, move.to);
    if (!game) return null;
  }
  return game;
}
