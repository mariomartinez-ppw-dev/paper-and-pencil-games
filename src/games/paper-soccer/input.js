// Touch browsers capture the pointer on the pressed button. Check the real
// release target before accepting its click.
export function bindPaperSoccerMoves(app, play) {
  const target = (element) => element?.closest('[data-action="soccer-move"]');
  let press;

  app.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const button = target(event.target);
    press = button ? { button, pointerId: event.pointerId, released: false } : null;
  });

  window.addEventListener('pointerup', (event) => {
    if (press?.pointerId !== event.pointerId) return;
    press.released =
      target(document.elementFromPoint(event.clientX, event.clientY)) === press.button;
  });

  window.addEventListener('pointercancel', (event) => {
    if (press?.pointerId === event.pointerId) press = null;
  });

  app.addEventListener('keydown', (event) => {
    if (target(event.target) && event.repeat && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
    }
  });

  app.addEventListener('click', (event) => {
    const button = target(event.target);
    if (!button) return;
    const keyboard = event.detail === 0;
    const accepted = keyboard || (press?.button === button && press.released);
    press = null;
    if (accepted) play(button.dataset.point.split(',').map(Number), keyboard);
  });
}
