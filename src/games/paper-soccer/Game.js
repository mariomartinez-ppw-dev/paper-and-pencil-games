import { bottomGoal, goalLeft, goalRight, kickoff, outline, pitch, topGoal } from './config.js';

const { width, height } = pitch;
const directions = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];
const walls = outline.slice(1).map((end, index) => [outline[index], end]);

const between = (value, a, b) => value >= Math.min(a, b) && value <= Math.max(a, b);
const samePoint = ([x, y], [otherX, otherY]) => x === otherX && y === otherY;

function insidePitch([x, y]) {
  return (
    (between(x, 0, width) && between(y, 0, height)) ||
    (between(x, goalLeft, goalRight) && between(y, topGoal, bottomGoal))
  );
}

function onWall([x, y]) {
  return walls.some(([[ax, ay], [bx, by]]) => between(x, ax, bx) && between(y, ay, by));
}

function availableSegment(from, to, moves) {
  const midpoint = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  return (
    insidePitch(to) &&
    insidePitch(midpoint) &&
    !onWall(midpoint) &&
    !moves.some(
      (move) =>
        (samePoint(from, move.from) && samePoint(to, move.to)) ||
        (samePoint(from, move.to) && samePoint(to, move.from)),
    )
  );
}

export function createGame(first = 0) {
  return {
    first,
    turn: first,
    ball: kickoff,
    moves: [],
    bounced: false,
    done: false,
    winner: null,
    reason: null,
  };
}

export function legalMoves(state) {
  if (state.done) return [];
  const [x, y] = state.ball;
  return directions
    .map(([dx, dy]) => [x + dx, y + dy])
    .filter((to) => availableSegment(state.ball, to, state.moves));
}

export function playMove(state, destination) {
  if (!Array.isArray(destination) || destination.length !== 2) return null;
  const ball = legalMoves(state).find((point) => samePoint(point, destination));
  if (!ball) return null;

  const next = {
    ...state,
    ball,
    moves: [...state.moves, { from: state.ball, to: ball, player: state.turn }],
    bounced: false,
  };
  if (ball[1] === topGoal || ball[1] === bottomGoal) {
    return { ...next, done: true, winner: ball[1] === topGoal ? 0 : 1, reason: 'goal' };
  }

  next.bounced =
    onWall(ball) || samePoint(ball, kickoff) || state.moves.some(({ to }) => samePoint(to, ball));
  if (!next.bounced) next.turn = 1 - state.turn;

  if (legalMoves(next).length === 0) {
    return { ...next, done: true, winner: 1 - next.turn, reason: 'blocked' };
  }
  return next;
}

// Restore from the starting player and destinations so turn, ownership and result
// are always derived by the same rules as live play.
export function restoreGame(saved) {
  if (
    ![0, 1].includes(saved?.first) ||
    !Array.isArray(saved.moves) ||
    saved.moves.length > (width + 1) * (bottomGoal - topGoal + 1) * 4
  ) {
    return null;
  }
  let state = createGame(saved.first);
  for (const move of saved.moves) {
    state = playMove(state, move?.to);
    if (!state) return null;
  }
  return state;
}
