import { renderGameOptionsDialog } from '../../game/view.js';
import { describePeekFleet, renderBattleBoard, renderBattleshipBattle } from './battle-view.js';

const noticeDuration = 1100;
const sunkNoticeDuration = 1800;
const activationKeys = ['Enter', ' '];

export function bindBattleshipBattle(app, session, show, audio, settings) {
  let hold = null;
  let noticeTimer;

  function setPeekLabels({ half, rival }, peeking) {
    half.classList.toggle('peeking', peeking);
    rival.classList.toggle('peek-rival', peeking);
    half.querySelector('[data-battle-waters]').hidden = peeking;
    half.querySelector('[data-battle-private]').hidden = !peeking;
    rival.querySelector('[data-battle-waters]').hidden = peeking;
    rival.querySelector('[data-battle-rival]').hidden = !peeking;
    rival.querySelector('[data-battle-board]').inert = peeking;
  }

  function endPeek() {
    if (!hold) return;
    const { button, player, half, rival } = hold;
    hold = null;
    if (!half.isConnected) return;
    const view = session.view();
    half.querySelector('[data-battle-board]').innerHTML =
      view?.stage === 'battle' ? renderBattleBoard(view, player) : '';
    half.querySelector('[data-battleship-cover]').hidden = true;
    half.querySelector('[data-battleship-turn]').hidden = false;
    setPeekLabels({ half, rival }, false);
    half.querySelector('[data-peek-description]').textContent = '';
    button.setAttribute('aria-pressed', 'false');
  }

  function startPeek(button, input) {
    if (hold) return false;
    const player = Number(button.dataset.battleshipPeek);
    const peek = session.peek(player);
    if (!peek) return false;
    const half = button.closest('[data-battle-side]');
    const rival = app.querySelector(`[data-battle-side="${1 - player}"]`);
    hold = { button, player, half, rival, ...input };
    const view = session.view();
    half.querySelector('[data-battle-board]').innerHTML = renderBattleBoard(view, player, { peek });
    half.querySelector('[data-battleship-turn]').hidden = true;
    half.querySelector('[data-battleship-cover]').hidden = false;
    setPeekLabels(hold, true);
    button.setAttribute('aria-pressed', 'true');
    half.querySelector('[data-peek-description]').textContent = describePeekFleet(
      view.options.size,
      peek,
    );
    return true;
  }

  function leave() {
    endPeek();
    clearTimeout(noticeTimer);
  }

  function render(view, shot = null) {
    leave();
    show(
      renderBattleshipBattle(view, shot) +
        renderGameOptionsDialog(settings, { gameId: 'battleship' }),
    );
    if (shot) {
      noticeTimer = setTimeout(
        () => {
          app.querySelectorAll('[data-battleship-message]').forEach((message) => {
            message.textContent = '';
          });
          app.querySelector('.shot-flash')?.classList.remove('shot-flash');
        },
        shot.result === 'sunk' ? sunkNoticeDuration : noticeDuration,
      );
    }
  }

  app.addEventListener('click', (event) => {
    const control = event.target.closest('[data-fire-cell]');
    if (!control || hold) return;
    const shot = session.fire(Number(control.dataset.firePlayer), Number(control.dataset.fireCell));
    if (!shot) return;
    audio.playMove(shot.result === 'miss' ? 0 : 1, 'battleshipMoveSound');
    const view = session.view();
    render(view, shot);
    if (event.detail === 0) {
      const selector =
        view.phase === 'finished'
          ? `[data-battleship="rematch"][data-value="${shot.player}"]`
          : `[data-fire-player="${view.turn}"]`;
      app.querySelector(selector)?.focus({ preventScroll: true });
    }
  });

  app.addEventListener('pointerdown', (event) => {
    const button = event.target.closest('[data-battleship-peek]');
    if (!button || !event.isPrimary || event.button !== 0) return;
    if (startPeek(button, { pointerId: event.pointerId }))
      button.setPointerCapture(event.pointerId);
  });

  function endPointer(event) {
    if (hold?.pointerId === event.pointerId) endPeek();
  }

  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);
  app.addEventListener('lostpointercapture', endPointer);
  app.addEventListener('contextmenu', (event) => {
    if (event.target.closest('[data-battleship-peek]')) event.preventDefault();
  });

  app.addEventListener('keydown', (event) => {
    const button = event.target.closest('[data-battleship-peek]');
    if (!button || !activationKeys.includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) startPeek(button, { key: event.key });
  });
  window.addEventListener('keyup', (event) => {
    if (hold?.key === event.key) {
      event.preventDefault();
      endPeek();
    }
  });
  app.addEventListener('focusout', (event) => {
    if (hold?.button === event.target) endPeek();
  });
  window.addEventListener('blur', endPeek);
  window.addEventListener('pagehide', endPeek);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) endPeek();
  });

  return { render, leave, endPeek };
}
