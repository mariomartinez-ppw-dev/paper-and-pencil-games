import { restoreGame as restoreRabbitRace } from '../games/rabbit-race/Game.js';
import Game from './Game.js';
import { restoreGame as restoreFourInARow } from '../games/four-in-a-row/Game.js';
import HexGame from '../games/hex/Game.js';
import { restoreGame as restorePaperSoccerGame } from '../games/paper-soccer/Game.js';
import { restoreGame as restoreRacetrackGame } from '../games/racetrack/Game.js';
import SproutsGame from '../games/sprouts/Game.js';
import TicTacToeGame from '../games/tic-tac-toe/Game.js';
import { applyAction, fire, readBattle } from '../games/battleship/Game.js';

export function battleshipReplaySource(game) {
  if (game?.phase !== 'finished') return null;
  const battle = readBattle(game);
  return battle && { done: true, initial: battle.initial, moves: battle.moves };
}

export function rabbitReplaySource(game) {
  if (!game?.done) return null;
  const moves = game.actions.flatMap(({ type }, index) =>
    type === 'move' || type === 'bush' ? [index + 1] : [],
  );
  if (moves.length) moves[moves.length - 1] = game.actions.length;
  return { ...game, moves };
}

export const replaySpeeds = [0.5, 1, 2];

export function hasReplay(game) {
  return Boolean(game?.done && Array.isArray(game.moves) && game.moves.length);
}

function initialGame(kind, source) {
  const players = source.players.map((player) => ({ ...player }));
  if (kind === 'dots') {
    const frame = new Game(source.n, players);
    frame.first = source.first;
    frame.turn = source.first;
    return frame;
  }
  if (kind === 'tic-tac-toe') {
    const frame = new TicTacToeGame(players);
    frame.xPlayer = source.xPlayer;
    frame.turn = source.xPlayer;
    return frame;
  }
  if (kind === 'hex') {
    const frame = new HexGame(source.size, players);
    frame.first = source.first;
    frame.turn = source.first;
    return frame;
  }
  if (kind === 'sprouts') {
    const frame = new SproutsGame(source.spotCount, players, () => 0.5);
    frame.first = source.first;
    frame.turn = source.first;
    frame.initialSpots = source.initialSpots.map((spot) => ({ ...spot, degree: 0 }));
    frame.spots = frame.initialSpots.map((spot) => ({ ...spot }));
    return frame;
  }
  throw new RangeError(`Unsupported replay kind: ${kind}`);
}

function applyMove(kind, frame, move) {
  if (kind === 'dots') return frame.play(move.direction, move.row, move.column);
  if (kind === 'tic-tac-toe') return frame.play(move.cell);
  if (kind === 'hex') return frame.play(move.cell);
  if (kind === 'sprouts') return frame.play(move.startId, move.endId, move.points);
  return null;
}

export function replayFrame(kind, source, moveIndex) {
  if (!hasReplay(source)) return null;
  const limit = Math.max(0, Math.min(source.moves.length, Number(moveIndex) || 0));
  if (kind === 'battleship') {
    let frame = source.initial;
    for (const { player, cell } of source.moves.slice(0, limit)) {
      const result = applyAction(frame, fire(player, cell));
      if (!result) return null;
      frame = result.state;
    }
    return frame;
  }
  if (kind === 'four-in-a-row') {
    const frame = restoreFourInARow(source, limit);
    return frame && { ...frame, players: source.players, replaying: true };
  }
  if (kind === 'racetrack') {
    const frame = restoreRacetrackGame(source, limit);
    return frame && { ...frame, players: source.players, replaying: true };
  }
  if (kind === 'rabbit-race') {
    const frame = restoreRabbitRace({
      ...source,
      actions: source.actions.slice(0, limit ? source.moves[limit - 1] : 0),
      preview: null,
    });
    return frame && { ...frame, players: source.players, replaying: true };
  }
  if (kind === 'paper-soccer') {
    const frame = restorePaperSoccerGame({
      first: source.first,
      moves: source.moves.slice(0, limit),
    });
    return frame && { ...frame, players: source.players, replaying: true };
  }
  const frame = initialGame(kind, source);
  for (const move of source.moves.slice(0, limit)) {
    if (!applyMove(kind, frame, move)) return null;
  }
  frame.replaying = true;
  return frame;
}
