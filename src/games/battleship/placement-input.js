import { t } from '../../i18n.js';
import { blockedPlacementCells, cellPosition } from './placement.js';
import { renderPlacementPreview } from './placement-view.js';

export function bindBattleshipPlacement(app, session, render) {
  let drag = null;

  function cancel() {
    const previous = drag;
    drag = null;
    if (previous?.moving && previous.board.isConnected) render();
  }

  function redrawPreview(board, view, preview) {
    board.querySelector('[data-placement-preview]').innerHTML = renderPlacementPreview(
      view.size,
      preview,
      drag.blocked,
    );
    for (const ship of board.querySelectorAll('[data-ship]')) {
      ship.classList.toggle('selected', ship.dataset.ship === view.selected);
    }
    board.querySelectorAll('[data-placement-ship]').forEach((cell) => {
      cell.setAttribute('aria-pressed', String(cell.dataset.placementShip === view.selected));
    });
    const editor = board.closest('.battleship-placement');
    editor.querySelector('[data-battleship="rotate"]').hidden = false;
    editor.querySelector('[data-battleship="ready"]').disabled = true;
    const help = editor.querySelector('.battleship-help [role="status"]');
    const invalid = !preview.valid;
    help.classList.toggle('invalid', invalid);
    const message = t(invalid ? 'battleship.invalid' : 'battleship.editHelp');
    if (help.textContent !== message) help.textContent = message;
  }

  app.addEventListener('pointerdown', (event) => {
    const cell = event.target.closest('[data-placement-ship]');
    if (!cell || drag || !event.isPrimary || event.button !== 0) return;
    const board = cell.closest('.battleship-board');
    const view = session.view();
    const ship = view.fleet.find(({ id }) => id === cell.dataset.placementShip);
    const start = cellPosition(view.size, Math.min(...ship.cells));
    const grabbed = cellPosition(view.size, Number(cell.dataset.value));
    drag = {
      board,
      id: ship.id,
      pointerId: event.pointerId,
      size: view.size,
      x: event.clientX,
      y: event.clientY,
      rowOffset: grabbed.row - start.row,
      columnOffset: grabbed.column - start.column,
      grid: board.querySelector('.battleship-grid'),
    };
  });

  function position(event) {
    const { clientX, clientY } = event;
    const hit = document.elementFromPoint(clientX, clientY)?.closest('[data-battleship="cell"]');
    if (hit && drag.board.contains(hit)) {
      const { row, column } = cellPosition(drag.size, Number(hit.dataset.value));
      return { row: row - drag.rowOffset, column: column - drag.columnOffset };
    }

    const { top, left, width, height } = drag.grid.getBoundingClientRect();
    return {
      row: Math.floor(((clientY - top) * drag.size) / height) - drag.rowOffset,
      column: Math.floor(((clientX - left) * drag.size) / width) - drag.columnOffset,
    };
  }

  window.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId || !drag.board.isConnected) return;
    if (!drag.moving) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
      session.place('ship', drag.id);
      const { size, fleet } = session.view();
      drag.blocked = blockedPlacementCells(size, fleet, drag.id);
      drag.board.setPointerCapture(drag.pointerId);
      drag.board.classList.add('dragging');
      drag.moving = true;
    }
    const destination = position(event);
    const previous = drag.last;
    drag.last = { ...destination, x: event.clientX, y: event.clientY };
    if (previous?.row !== destination.row || previous.column !== destination.column) {
      redrawPreview(drag.board, session.view(), session.preview(destination));
    }
  });

  window.addEventListener('pointerup', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!drag.moving || !drag.board.isConnected) {
      drag = null;
      return;
    }
    // If the pointer stayed still, commit the position shown in the preview.
    const { last } = drag;
    const destination =
      last.x === event.clientX && last.y === event.clientY ? last : position(event);
    drag = null;
    event.preventDefault();
    session.place('move', destination);
    render();
  });
  const cancelPointer = (event) => {
    if (drag?.pointerId === event.pointerId) cancel();
  };
  window.addEventListener('pointercancel', cancelPointer);
  app.addEventListener('lostpointercapture', (event) => {
    // Touch starts with implicit capture on the cell, which loses it when the board takes over.
    if (event.target === drag?.board) cancelPointer(event);
  });
  window.addEventListener('blur', cancel);
  window.addEventListener('pagehide', cancel);
  app.addEventListener('contextmenu', (event) => {
    if (event.target.closest('[data-placement-ship]')) event.preventDefault();
  });

  return {
    clear: () => {
      drag = null;
    },
  };
}
