import { availableMoves } from './Game.js';
import { columns, neighborInDirection, rows } from './board.js';
import { coordinates, spacing } from './view.js';

const directions = {
  ArrowUp: [0, -1],
  ArrowRight: [1, 0],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
};

function nearestPoint(board, event, radius) {
  const matrix = board.getScreenCTM();
  if (!matrix) return null;
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  const col = Math.floor(x / spacing);
  const row = Math.floor(y / spacing);
  if (col < 0 || col >= columns || row < 0 || row >= rows) return null;
  const point = row * columns + col;
  const [cx, cy] = coordinates(point);
  return Math.hypot(x - cx, y - cy) <= radius ? point : null;
}

export function bindMoves(app, currentGame, { move, selectBush }) {
  let gesture;
  app.addEventListener('pointerdown', (event) => {
    const board = event.target.closest('[data-rabbit-board]');
    const game = currentGame();
    if (!board || !['move', 'bush'].includes(game?.phase) || gesture || event.button !== 0) return;
    const token = event.target.closest('[data-rabbit-token]');
    gesture = {
      id: event.pointerId,
      phase: game.phase,
      turn: game.turn,
      drag: game.phase === 'move' && Number(token?.dataset.rabbitToken) === game.turn,
    };
    app.setPointerCapture(event.pointerId);
  });
  app.addEventListener('pointermove', (event) => {
    if (gesture?.id !== event.pointerId || !gesture.drag) return;
    const board = app.querySelector('[data-rabbit-board]');
    const game = currentGame();
    if (!board || game?.phase !== 'move' || game.turn !== gesture.turn) return;
    const point = nearestPoint(board, event, 12);
    if (availableMoves(game).includes(point)) move(point);
  });
  app.addEventListener('pointerup', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const { drag, phase, turn } = gesture;
    gesture = undefined;
    const board = app.querySelector('[data-rabbit-board]');
    const game = currentGame();
    if (!board || game?.phase !== phase || game.turn !== turn) return;
    const point = nearestPoint(board, event, drag ? 12 : 19);
    if (point === null) return;
    if (phase === 'bush') selectBush(point);
    else if (availableMoves(game).includes(point)) move(point);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    app.addEventListener(type, (event) => {
      if (gesture?.id === event.pointerId) gesture = undefined;
    });
  }
  app.addEventListener('keydown', (event) => {
    const board = event.target;
    if (!board.matches('[data-rabbit-board]')) return;
    const game = currentGame();
    const direction = Object.hasOwn(directions, event.key) ? directions[event.key] : undefined;
    if (direction && game?.phase === 'move') {
      event.preventDefault();
      if (!event.repeat) move(neighborInDirection(game.positions[game.turn], ...direction), true);
    }
    if (game?.phase !== 'bush') return;
    const cursor = board.querySelector('[data-rabbit-bush-cursor]');
    if (!cursor) return;
    const point = Number(cursor.dataset.rabbitBushCursor);
    if (direction) {
      event.preventDefault();
      const next = neighborInDirection(point, ...direction);
      if (next === null) return;
      const [x, y] = coordinates(next);
      cursor.dataset.rabbitBushCursor = next;
      cursor.setAttribute('cx', x);
      cursor.setAttribute('cy', y);
      cursor.classList.add('visible');
    } else if (['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) selectBush(point, true);
    }
  });
}
