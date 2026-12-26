import { positionDropPreview } from './view.js';

export function bindFourInARowInput(container, drop) {
  let gesture;

  container.addEventListener('contextmenu', (event) => {
    if (event.target.closest('.four-board')) event.preventDefault();
  });

  function columnAt(board, event) {
    const box = board.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX >= box.right ||
      event.clientY < box.top ||
      event.clientY >= box.bottom
    )
      return null;
    const buttons = board.querySelectorAll('[data-four-column]');
    return buttons[Math.floor(((event.clientX - box.left) / box.width) * buttons.length)];
  }

  function updatePreview(board, button) {
    positionDropPreview(
      board,
      Number(button?.dataset.fourColumn),
      Number(button?.dataset.row ?? -1),
    );
  }

  function currentGesture(event) {
    if (gesture?.board.isConnected && gesture.id === event.pointerId) return gesture;
    return null;
  }

  function finish(event) {
    const current = currentGesture(event);
    if (!current) return;
    const { board } = current;
    gesture = undefined;
    updatePreview(board);
    if (board.hasPointerCapture(event.pointerId)) board.releasePointerCapture(event.pointerId);
    if (event.type !== 'pointerup' || container.querySelector('dialog[open]')) return;
    const button = columnAt(board, event);
    if (button) drop(Number(button.dataset.fourColumn), false);
  }

  container.addEventListener('pointerdown', (event) => {
    const board = event.target.closest('.four-board');
    if (
      !board?.querySelector('[data-four-release]') ||
      board.hasAttribute('data-dropping') ||
      gesture?.board.isConnected ||
      !event.isPrimary ||
      event.button !== 0 ||
      container.querySelector('dialog[open]')
    )
      return;
    gesture = { board, id: event.pointerId };
    board.setPointerCapture(event.pointerId);
    updatePreview(board, columnAt(board, event));
  });
  container.addEventListener('pointermove', (event) => {
    const current = currentGesture(event);
    if (current) updatePreview(current.board, columnAt(current.board, event));
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    container.addEventListener(type, finish);
  }

  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-four-column][aria-disabled="false"]');
    if (!button || event.detail !== 0 || gesture?.board.isConnected) return;
    drop(Number(button.dataset.fourColumn), true);
  });
}
