import { animateStrokeSequence } from '../../game/stroke.js';
import { routeFromHash } from '../../router.js';
import { describePeekFleet, renderBattleBoard, renderBattleshipBattle } from './battle-view.js';

const noticeDuration = 1100;
const sunkNoticeDuration = 1800;
const sunkStrokePause = 100;
const salvoPause = 80;
const activationKeys = ['Enter', ' '];

export function bindBattleshipBattle(
  app,
  session,
  show,
  audio,
  renderOptions,
  reducedMotion,
  onFinish,
) {
  let hold = null;
  let noticeTimer;
  let currentShot;
  let sequence;
  let salvoTimer;
  let focusShots = false;
  let refreshOnReturn = false;
  const queuedShots = [];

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
    if (hold || button.disabled) return false;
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

  function isDrawing() {
    return Boolean(currentShot || salvoTimer);
  }

  function cancelDrawings() {
    sequence?.cancel();
    sequence = undefined;
    currentShot = undefined;
    clearTimeout(salvoTimer);
    salvoTimer = undefined;
    queuedShots.length = 0;
  }

  function leave() {
    endPeek();
    cancelDrawings();
    clearTimeout(noticeTimer);
    focusShots = false;
  }

  function orientOptions() {
    const dialog = app.querySelector('#game-options');
    if (!dialog?.open) {
      const topTurn = app.querySelector('[data-battle-side="1"] .battleship-panel.active');
      dialog?.classList.toggle('face-top', Boolean(topTurn));
    }
  }

  function render(view) {
    leave();
    show(renderBattleshipBattle(view) + renderOptions(view.turn === 1));
    app.querySelector('#game-options')?.addEventListener('close', orientOptions);
  }

  function present(view, shot, drawing) {
    const battlefield = app.querySelector('.battleship-battle');
    if (!battlefield) return;
    clearTimeout(noticeTimer);
    const activeElement = document.activeElement;
    const optionsFocused = activeElement?.matches('[data-action="open-game-options"]');
    const focusedShot = activeElement?.matches('[data-fire-cell]')
      ? {
          player: activeElement.dataset.firePlayer,
          cell: activeElement.dataset.fireCell,
        }
      : null;
    battlefield.outerHTML = renderBattleshipBattle(view, shot, null, drawing);
    orientOptions();
    if (optionsFocused) app.querySelector('[data-action="open-game-options"]')?.focus();
    else if (focusShots && !app.querySelector('#game-options')?.open) {
      const sameShot = focusedShot
        ? app.querySelector(
            `[data-fire-player="${focusedShot.player}"][data-fire-cell="${focusedShot.cell}"]:not(:disabled)`,
          )
        : null;
      (sameShot ?? app.querySelector('[data-fire-cell]:not(:disabled)'))?.focus({
        preventScroll: true,
      });
    }

    if (shot && !drawing) {
      noticeTimer = setTimeout(
        () => {
          app.querySelectorAll('[data-battleship-message]').forEach((message) => {
            message.textContent = '';
          });
        },
        shot.result === 'sunk' ? sunkNoticeDuration : noticeDuration,
      );
    }
  }

  function shotStrokes(shot) {
    if (shot.result === 'miss') {
      return [{ duration: 80, sound: () => audio.playPencilTap('battleshipMoveSound') }];
    }

    const pencil =
      (duration, continuous = true) =>
      () =>
        audio.playPencilStroke('battleshipMoveSound', { duration, continuous });

    const half = app.querySelector(`[data-battle-side="${shot.player}"]`);
    const mark = half.querySelectorAll(`[data-shot-cell="${shot.cell}"] [data-shot-stroke]`);
    const markDuration = 90;
    const strokes = Array.from(mark, (path) => ({
      path,
      duration: markDuration,
      sound: pencil(markDuration),
    }));
    if (shot.result === 'sunk') {
      const ship = half.querySelector(`[data-battle-board] [data-ship="${shot.shipId}"]`);
      const [outward, remaining] = ship?.querySelectorAll('[data-sunk-stroke] path') ?? [];
      if (outward && remaining) {
        const strikeDuration = 250;
        const outwardLength = outward.getTotalLength();
        const outwardDuration = Math.round(
          (strikeDuration * outwardLength) / (outwardLength + remaining.getTotalLength()),
        );
        strokes.push(
          { duration: sunkStrokePause },
          { path: outward, duration: outwardDuration, sound: pencil(strikeDuration, false) },
          { path: remaining, duration: strikeDuration - outwardDuration },
        );
      }
    }
    return strokes;
  }

  function drawNextShot() {
    currentShot = queuedShots.shift();
    const { view, shot } = currentShot;
    const finished = view.phase === 'finished';
    const instant = reducedMotion.matches;
    if (instant && !finished) present(view, shot);
    else {
      const shown = finished
        ? view
        : {
            ...view,
            turn: shot.player,
            shotsRemaining: view.turn === shot.player ? view.shotsRemaining : 0,
          };
      present(shown, shot, {
        locked: session.view().turn !== shot.player,
        queuedCells: new Set(queuedShots.map(({ shot }) => shot.cell)),
      });
    }

    sequence = animateStrokeSequence(shotStrokes(shot), {
      reducedMotion: instant,
      onFinish() {
        sequence = undefined;
        currentShot = undefined;
        if (finished) onFinish();
        else if (
          queuedShots.length &&
          !reducedMotion.matches &&
          view.options.salvo &&
          view.turn === shot.player
        ) {
          salvoTimer = setTimeout(() => {
            salvoTimer = undefined;
            if (queuedShots.length) drawNextShot();
            else present(view, shot);
          }, salvoPause);
        } else if (queuedShots.length) drawNextShot();
        else if (reducedMotion.matches || instant) return;
        else present(view, shot);
      },
    });
  }

  app.addEventListener('click', (event) => {
    const control = event.target.closest('[data-fire-cell]');
    if (!control || control.disabled || hold) return;
    const shot = session.fire(Number(control.dataset.firePlayer), Number(control.dataset.fireCell));
    if (!shot) return;
    const view = session.view();
    focusShots = event.detail === 0;
    audio.vibrate(shot.result === 'miss' ? 12 : 35);
    if (reducedMotion.matches) cancelDrawings();
    queuedShots.push({ view, shot });
    if (!isDrawing()) drawNextShot();
    else {
      control.disabled = true;
      if (view.turn !== shot.player) {
        app.querySelectorAll('[data-fire-cell]').forEach((button) => (button.disabled = true));
      } else if (focusShots) {
        app.querySelector('[data-fire-cell]:not(:disabled)')?.focus({ preventScroll: true });
      }
    }
  });

  function revealSavedBattle() {
    if (routeFromHash(location.hash).name !== 'battleship-placement') return;
    const view = session.view();
    if (view?.phase === 'finished') onFinish();
    else if (view?.stage === 'battle') present(view);
  }

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches || !isDrawing()) return;
    if (queuedShots.length || salvoTimer) {
      cancelDrawings();
      revealSavedBattle();
    } else if (currentShot) {
      const { view, shot } = currentShot;
      sequence?.reduceMotion();
      if (view.phase !== 'finished') present(view, shot);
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
  window.addEventListener('pagehide', () => {
    refreshOnReturn = isDrawing();
    leave();
  });
  window.addEventListener('pageshow', () => {
    if (!refreshOnReturn) return;
    refreshOnReturn = false;
    revealSavedBattle();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    endPeek();
    if (!isDrawing()) return;
    cancelDrawings();
    revealSavedBattle();
  });

  return { render, leave, endPeek };
}
