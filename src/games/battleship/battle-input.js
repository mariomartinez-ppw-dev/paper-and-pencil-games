import { animateStrokeSequence } from '../../game/stroke.js';
import { routeFromHash } from '../../router.js';
import { describePeekFleet, renderBattleBoard, renderBattleshipBattle } from './battle-view.js';
import { boardCoordinate } from './board-view.js';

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
  let aim = null;
  let touchShotPointer;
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
    cancelAim();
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
    cancelInteractions();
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
    if (aim) updateAim();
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

  function fire(control, keyboard = false) {
    if (!control?.matches('[data-fire-cell]:enabled') || hold) return;
    const shot = session.fire(Number(control.dataset.firePlayer), Number(control.dataset.fireCell));
    if (!shot) return;
    const view = session.view();
    focusShots = keyboard;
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
  }

  app.addEventListener('click', (event) => {
    if (event.pointerType === 'touch') return;
    fire(event.target.closest('[data-fire-cell]'), event.detail === 0);
  });

  app.addEventListener(
    'click',
    (event) => {
      // A touch can still produce a click after the gesture was handled or canceled.
      if (event.pointerType !== 'touch' || event.pointerId !== touchShotPointer) return;
      touchShotPointer = undefined;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true },
  );

  function clearAimPreview() {
    if (!aim?.cell) return;
    const board = aim.cell.closest('.battleship-board');
    const waters = board.closest('.battleship-waters');
    board.querySelectorAll('[data-aim-mark]').forEach((mark) => {
      mark.removeAttribute('data-aim-mark');
    });
    waters.classList.remove('aiming');
    waters.querySelector('[data-aim-coordinate]').textContent = '';
    aim.cell = null;
  }

  function cancelAim() {
    clearAimPreview();
    aim = null;
  }

  function cancelInteractions() {
    cancelAim();
    endPeek();
  }

  function updateAim(event) {
    if (event) {
      aim.x = event.clientX;
      aim.y = event.clientY;
    }
    const half = app.querySelector(`[data-battle-side="${aim.player}"]`);
    const board = half?.querySelector('.battleship-board');
    if (!board?.querySelector('[data-fire-cell]:enabled')) {
      cancelAim();
      return null;
    }
    // Hit-test the visible board so capture and the upper board's rotation don't affect aiming.
    const cell = document.elementFromPoint(aim.x, aim.y)?.closest('[data-battle-cell]');
    if (cell && cell === aim.cell) return cell;
    clearAimPreview();
    if (!cell || !board.contains(cell)) return null;

    const index = Number(cell.dataset.battleCell);
    const row = Math.floor(index / aim.size);
    const column = index % aim.size;
    const waters = board.closest('.battleship-waters');
    const cells = board.querySelectorAll('[data-battle-cell]');
    for (let guide = row * aim.size; guide < index; guide++) {
      cells[guide].dataset.aimMark = 'guide';
    }
    for (let guide = column; guide < index; guide += aim.size) {
      cells[guide].dataset.aimMark = 'guide';
    }
    board.querySelector(`[data-board-row="${row}"]`).dataset.aimMark = 'label';
    board.querySelector(`[data-board-column="${column}"]`).dataset.aimMark = 'label';
    cell.dataset.aimMark = 'target';
    waters.classList.add('aiming');
    waters.querySelector('[data-aim-coordinate]').textContent = boardCoordinate(aim.size, index);
    aim.cell = cell;
    return cell;
  }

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
    if (event.pointerId === touchShotPointer) touchShotPointer = undefined;
    if (!event.isPrimary || event.button !== 0) return;
    const peek = event.target.closest('[data-battleship-peek]');
    if (peek) {
      if (startPeek(peek, { pointerId: event.pointerId })) peek.setPointerCapture(event.pointerId);
      return;
    }

    const cell = event.target.closest('[data-battle-cell]');
    if (event.pointerType !== 'touch' || !cell || aim || hold) return;
    if (!cell.closest('.battleship-board').querySelector('[data-fire-cell]:enabled')) return;
    touchShotPointer = event.pointerId;
    aim = {
      pointerId: event.pointerId,
      player: Number(cell.closest('[data-battle-side]').dataset.battleSide),
      size: session.view().options.size,
    };
    event.preventDefault();
    // Capture on the app because the board can be replaced while salvo shots animate.
    app.setPointerCapture(event.pointerId);
    updateAim(event);
  });

  function cancelPointer(event) {
    if (aim?.pointerId === event.pointerId) cancelAim();
    if (hold?.pointerId === event.pointerId) endPeek();
  }

  window.addEventListener('pointermove', (event) => {
    if (aim?.pointerId === event.pointerId) updateAim(event);
  });
  window.addEventListener('pointerup', (event) => {
    if (aim?.pointerId === event.pointerId) {
      const cell = updateAim(event);
      cancelAim();
      fire(cell);
    }
    if (hold?.pointerId === event.pointerId) endPeek();
  });
  window.addEventListener('pointercancel', cancelPointer);
  app.addEventListener('lostpointercapture', (event) => {
    // Ignore the cell's implicit capture loss when the app takes over.
    if (event.target === app || event.target === hold?.button) cancelPointer(event);
  });
  app.addEventListener('contextmenu', (event) => {
    if (aim || event.target.closest('[data-battleship-peek]')) event.preventDefault();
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
  window.addEventListener('blur', cancelInteractions);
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
    cancelInteractions();
    if (!isDrawing()) return;
    cancelDrawings();
    revealSavedBattle();
  });

  return { render, leave, cancelInteractions };
}
