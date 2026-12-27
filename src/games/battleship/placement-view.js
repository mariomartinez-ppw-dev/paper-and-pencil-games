import { renderGameOptionsTrigger } from '../../game/view.js';
import { displayPlayerName, t } from '../../i18n.js';
import { escapeHtml } from '../../utils.js';
import { renderBoard, renderShip } from './board-view.js';

const action = (id, label, attributes = '') =>
  `<button type="button" data-action="battleship-placement" data-battleship="${id}" ${attributes}>${label}</button>`;

export function renderPlacementPreview(size, preview, blocked = []) {
  if (!preview) return '';
  const markers = (cells, className) =>
    cells
      .map(
        (cell) =>
          `<span aria-hidden="true" class="${className}" style="grid-area:${Math.floor(cell / size) + 2}/${(cell % size) + 2}"></span>`,
      )
      .join('');
  const ship = renderShip(size, preview.ship, { preview: true, invalid: !preview.valid });
  return (
    markers(blocked, 'battleship-blocked') +
    markers(preview.conflicts, 'battleship-conflict') +
    ship
  );
}

function renderPlacementBoard({ size, fleet, editing, selected, preview }) {
  const occupied = new Map(fleet.flatMap((ship) => ship.cells.map((cell) => [cell, ship.id])));
  const ships = fleet
    .map((ship) => renderShip(size, ship, { selected: ship.id === selected }))
    .join('');
  return renderBoard(
    size,
    t('battleship.board'),
    (cell, coord, area) => {
      const style = `class="battleship-cell" style="${area}"`;
      if (!editing) return `<span ${style} aria-hidden="true"></span>`;
      const shipId = occupied.get(cell);
      const label = shipId ? `${coord}, ${t(`battleship.ship.${shipId}`)}` : coord;
      const ship = shipId
        ? `data-placement-ship="${shipId}" aria-pressed="${shipId === selected}"`
        : '';
      return action('cell', '', `${style} data-value="${cell}" ${ship} aria-label="${label}"`);
    },
    `${ships}<div data-placement-preview>${renderPlacementPreview(size, preview)}</div>`,
  );
}

export function renderBattleshipPlacement(view, { concealed = false } = {}) {
  if (view.stage === 'pass') {
    return `<section class="center battleship-transition">
      <h1 tabindex="-1" id="battleship-heading">${t('battleship.passTitle')}</h1>
      ${action('pass', t('battleship.passButton'))}
    </section>`;
  }
  const { editing, preview, selected, size } = view;
  const player = view.players?.[view.player];
  const name = player
    ? escapeHtml(displayPlayerName(player))
    : t('battleship.player', { number: view.player + 1 });
  const editHelp = t('battleship.editHelp');
  const invalidHelp = t('battleship.invalid');
  const randomLabel = t('battleship.random');
  const editLabel = t('battleship.edit');
  const rotateLabel = t('battleship.rotate');
  const help = `<div class="battleship-help">
      <span aria-hidden="true">${editHelp}</span>
      <span aria-hidden="true">${invalidHelp}</span>
      ${editing ? `<span role="status"${preview ? ' class="invalid"' : ''}>${preview ? invalidHelp : editHelp}</span>` : `<span>${t('battleship.placementHelp')}</span>`}
    </div>`;
  const board = concealed ? renderPlacementBoard({ size, fleet: [] }) : renderPlacementBoard(view);
  const ready = concealed
    ? action('reveal', t('battleship.revealPlacement'), 'class="battleship-ready"')
    : action(
        'ready',
        t('battleship.ready'),
        `class="battleship-ready"${preview ? ' disabled' : ''}`,
      );
  return `<section class="battleship-placement${editing ? ' editing' : ''}" data-player-side="${view.player}"${concealed ? ' data-fleet-concealed' : ''}>
    <header class="battleship-heading">
      <span class="battleship-player">${name}</span>
      <h1 tabindex="-1" id="battleship-heading">${t('battleship.place')}</h1>
      <p class="note">${t('battleship.private')}</p>
    </header>
    <div class="battleship-tools"${concealed ? ' inert' : ''}>
      <div class="battleship-tool-row battleship-tool-reserve" inert>
        <button type="button">${randomLabel}</button>
        <div><button type="button">${editLabel}</button><button type="button">${rotateLabel}</button></div>
      </div>
      <div class="battleship-tool-row">
        ${action('random', randomLabel)}
        ${editing ? action('rotate', rotateLabel, selected ? '' : 'hidden') : action('edit', editLabel)}
      </div>
    </div>
    <div class="battleship-placement-board">${board}</div>
    <footer class="battleship-placement-footer">
      ${help}
      <div class="battleship-placement-actions">
        ${ready}
        ${renderGameOptionsTrigger({ compact: true })}
      </div>
    </footer>
  </section>`;
}
