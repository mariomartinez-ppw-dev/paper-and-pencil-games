import { availableMoves } from './Game.js';
import { columns, neighborInDirection, neighbors, rows } from './board.js';
import { coordinates, showBushPreview, spacing } from './view.js';

const directions = {
  ArrowUp: [0, -1],
  ArrowRight: [1, 0],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
};

function nearestPoint(board, event, snap = false) {
  const matrix = board.getScreenCTM();
  if (!matrix) return null;
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  const col = Math.floor(x / spacing);
  const row = Math.floor(y / spacing);
  if (col < 0 || col >= columns || row < 0 || row >= rows) return null;
  const point = row * columns + col;
  const [cx, cy] = coordinates(point);
  return snap || Math.hypot(x - cx, y - cy) * Math.hypot(matrix.a, matrix.b) <= 22 ? point : null;
}

export function bindMoves(app, currentGame, { move, selectBush }) {
  const boardSelector = '[data-rabbit-board]';
  let gesture;
  let bushCursor;
  let invalidSelection;

  function resetPreview(board, game) {
    const point = game.preview ?? (invalidSelection?.game === game ? invalidSelection.point : null);
    showBushPreview(board, game, point, true);
  }

  function selectPoint(point, keyboard) {
    selectBush(point, keyboard);
    const board = app.querySelector(boardSelector);
    const game = currentGame();
    invalidSelection = game.bushNotice ? { game, point } : undefined;
    bushCursor = { board, point };
    resetPreview(board, game);
  }

  app.addEventListener('pointerdown', (event) => {
    const board = event.target.closest(boardSelector);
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
    if (game.phase === 'bush') {
      const point = nearestPoint(board, event, true);
      showBushPreview(board, game, point, point === game.preview);
    }
  });

  app.addEventListener('pointermove', (event) => {
    if (gesture && gesture.id !== event.pointerId) return;
    const board = gesture ? app.querySelector(boardSelector) : event.target.closest(boardSelector);
    const game = currentGame();
    if (
      !board ||
      !game ||
      (gesture && (game.phase !== gesture.phase || game.turn !== gesture.turn))
    )
      return;
    if (game.phase === 'bush' && (gesture || event.pointerType === 'mouse')) {
      const point = nearestPoint(board, event, true);
      showBushPreview(board, game, point, point === game.preview);
    } else if (gesture?.drag && game.phase === 'move') {
      const point = nearestPoint(board, event);
      if (availableMoves(game).includes(point)) move(point);
    }
  });

  app.addEventListener('pointerout', (event) => {
    const board = event.target.closest(boardSelector);
    const game = currentGame();
    if (board && !gesture && game?.phase === 'bush' && !board.contains(event.relatedTarget)) {
      resetPreview(board, game);
    }
  });

  app.addEventListener('pointerup', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const { phase, turn } = gesture;
    gesture = undefined;
    const board = app.querySelector(boardSelector);
    const game = currentGame();
    if (!board || game?.phase !== phase || game.turn !== turn) return;
    const point = nearestPoint(board, event, phase === 'bush');
    if (phase === 'bush') {
      if (point === null) resetPreview(board, game);
      else selectPoint(point, false);
    } else if (availableMoves(game).includes(point)) move(point);
  });

  for (const type of ['pointercancel', 'lostpointercapture']) {
    app.addEventListener(type, (event) => {
      if (gesture?.id !== event.pointerId) return;
      gesture = undefined;
      const board = app.querySelector(boardSelector);
      const game = currentGame();
      if (board && game?.phase === 'bush') resetPreview(board, game);
    });
  }

  app.addEventListener('focusin', (event) => {
    const board = event.target;
    const game = currentGame();
    if (!board.matches(boardSelector) || !board.matches(':focus-visible') || game?.phase !== 'bush')
      return;
    const point =
      game.preview ??
      neighbors(game.positions[game.turn], game.bushes)[0] ??
      game.positions[game.turn];
    bushCursor = { board, point };
    showBushPreview(board, game, point, point === game.preview);
  });

  app.addEventListener('focusout', (event) => {
    const board = event.target;
    const game = currentGame();
    if (board.matches(boardSelector) && game?.phase === 'bush') resetPreview(board, game);
  });

  app.addEventListener('keydown', (event) => {
    const board = event.target;
    if (!board.matches(boardSelector)) return;
    const game = currentGame();
    const direction = Object.hasOwn(directions, event.key) ? directions[event.key] : undefined;
    if (direction && game?.phase === 'move') {
      event.preventDefault();
      if (!event.repeat) move(neighborInDirection(game.positions[game.turn], ...direction), true);
    }
    if (game?.phase !== 'bush') return;
    const point =
      bushCursor?.board === board ? bushCursor.point : (game.preview ?? game.positions[game.turn]);
    if (direction) {
      event.preventDefault();
      const next = neighborInDirection(point, ...direction);
      if (next === null) return;
      bushCursor = { board, point: next };
      showBushPreview(board, game, next, next === game.preview);
    } else if (['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) selectPoint(point, true);
    }
  });
}
