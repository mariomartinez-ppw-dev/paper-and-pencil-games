const targetSelector = '[data-race-target]';

export function bindRacetrackMoves(app, play) {
  let gesture;

  function preview(board, target) {
    board.querySelector('.race-target-selected')?.classList.remove('race-target-selected');
    const line = board.querySelector('[data-race-preview]');
    line.setAttribute('visibility', target ? 'visible' : 'hidden');
    board.toggleAttribute(
      'data-race-warning-active',
      Boolean(target?.hasAttribute('data-race-risk')),
    );
    if (!target) return;
    target.classList.add('race-target-selected');
    const [x, y] = target.dataset.raceTarget.split(',');
    line.setAttribute('x2', x);
    line.setAttribute('y2', y);
  }

  function nearest(board, { clientX, clientY }) {
    let best = null;
    // Use grid spacing so hit areas scale with the rendered track.
    let distance =
      (board.clientWidth / Number(board.style.getPropertyValue('--race-width'))) * 0.68;
    for (const target of board.querySelectorAll(targetSelector)) {
      const { left, top, width, height } = target.getBoundingClientRect();
      const gap = Math.hypot(clientX - left - width / 2, clientY - top - height / 2);
      if (gap > distance) continue;
      best = target;
      distance = gap;
    }
    return best;
  }

  app.addEventListener('pointerdown', (event) => {
    const board = event.target.closest('[data-race-board]');
    if (!board || !board.querySelector(targetSelector) || !event.isPrimary || event.button !== 0)
      return;
    event.preventDefault();
    board.setPointerCapture(event.pointerId);
    gesture = { board, id: event.pointerId };
    preview(board, nearest(board, event));
  });

  app.addEventListener('pointermove', (event) => {
    if (gesture?.id !== event.pointerId) return;
    preview(gesture.board, nearest(gesture.board, event));
  });

  app.addEventListener('pointerup', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const { board } = gesture;
    const target = nearest(board, event);
    gesture = null;
    preview(board, null);
    if (target) play(target.dataset.raceTarget.split(',').map(Number), false);
  });

  function cancel(event) {
    if (gesture?.id !== event.pointerId) return;
    preview(gesture.board, null);
    gesture = null;
  }
  app.addEventListener('pointercancel', cancel);
  app.addEventListener('lostpointercapture', cancel);

  app.addEventListener('focusin', (event) => {
    const target = event.target.closest(targetSelector);
    if (target) preview(target.closest('[data-race-board]'), target);
  });
  app.addEventListener('focusout', (event) => {
    const target = event.target.closest(targetSelector);
    if (target) preview(target.closest('[data-race-board]'), null);
  });
  app.addEventListener('keydown', (event) => {
    if (
      event.target.closest(targetSelector) &&
      event.repeat &&
      ['Enter', ' '].includes(event.key)
    ) {
      event.preventDefault();
    }
  });
  app.addEventListener('click', (event) => {
    const target = event.target.closest(targetSelector);
    if (target && event.detail === 0) play(target.dataset.raceTarget.split(',').map(Number), true);
  });
}
