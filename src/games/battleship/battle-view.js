import { renderGameOptionsTrigger } from '../../game/view.js';
import { t } from '../../i18n.js';
import { gameById, gameIds } from '../registry.js';
import { boardCoordinate, renderBoard, renderShip, shipDrawing } from './board-view.js';

const playerName = (player) => t('battleship.player', { number: player + 1 });

export function describePeekFleet(size, board) {
  return board.revealedShips
    .map(({ id, cells }) => {
      const coordinates = cells
        .slice()
        .sort((a, b) => a - b)
        .map((cell) => boardCoordinate(size, cell));
      return `${t(`battleship.ship.${id}`)}: ${coordinates.join(', ')}.`;
    })
    .join(' ');
}

function shotMessage(shot) {
  return t(`battleship.shot.${shot.result}`, {
    ship: shot.shipId ? t(`battleship.ship.${shot.shipId}`) : '',
  });
}

function shotMark(shot) {
  if (!shot) return '';
  if (shot.result === 'miss') return '<span class="battleship-miss" aria-hidden="true"></span>';
  return `<svg class="battleship-hit" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4 Q11 10 20 20 M20 4 Q13 10 4 20"/></svg>`;
}

export function renderBattleBoard(view, player, { peek, shot } = {}) {
  const { size } = view.options;
  const target = 1 - player;
  const board = peek ?? view.boards[target];
  const active = !peek && view.turn === player && view.phase === 'battle';
  const hits = new Map(board.shots.map((shot) => [shot.cell, shot]));
  const sunk = new Set(board.fleet.filter((ship) => ship.sunk).map((ship) => ship.id));
  const struckCells = new Set(
    board.revealedShips.filter(({ id }) => sunk.has(id)).flatMap(({ cells }) => cells),
  );
  const ships = board.revealedShips
    .map((ship) => renderShip(size, ship, { sunk: sunk.has(ship.id) }))
    .join('');
  const label = t(peek ? 'battleship.ownWaters' : 'battleship.waters', {
    player: playerName(target),
  });

  return renderBoard(
    size,
    label,
    (cell, coord, area) => {
      const recorded = hits.get(cell);
      const struck = struckCells.has(cell);
      const animated = !peek && shot?.player === player && shot.cell === cell;
      const color = peek ? target : player;
      const attrs = `class="battleship-cell${animated ? ' shot-flash' : ''}" style="${area}"
      data-shot-ink="${color}"${recorded ? ` data-shot-result="${recorded.result}"` : ''}`;
      const description =
        struck && recorded?.result !== 'sunk'
          ? `${coord}, ${t('battleship.shipSunk')}`
          : recorded
            ? `${coord}, ${shotMessage(recorded)}`
            : coord;
      const mark = shotMark(recorded);
      if (active && !recorded) {
        return `<button type="button" ${attrs} data-fire-player="${player}" data-fire-cell="${cell}" aria-label="${description}">${mark}</button>`;
      }
      return `<span ${attrs}${recorded ? ` role="img" aria-label="${description}"` : ' aria-hidden="true"'}>${mark}</span>`;
    },
    ships,
  );
}

function renderFleetStatus(board) {
  const items = board.fleet
    .map(({ id, length, sunk }) => {
      const ship = t(`battleship.ship.${id}`);
      const label = t(sunk ? 'battleship.silhouetteSunk' : 'battleship.silhouetteIntact', { ship });
      return `<li class="battleship-ship${sunk ? ' sunk' : ''}" style="--ship-length:${length}" title="${label}" aria-label="${label}">${shipDrawing(id, true, sunk)}</li>`;
    })
    .join('');
  return `<ul class="battleship-fleet-status" aria-label="${t('battleship.fleetStatus')}">${items}</ul>`;
}

function renderHalf(view, player, shot) {
  const active = view.turn === player;
  const finished = view.phase === 'finished';
  const turnLabel = active
    ? view.options.salvo
      ? t('battleship.salvoTurn', { count: view.shotsRemaining })
      : t('battleship.yourTurn')
    : '';
  const winner = finished && view.winner === player;
  const summary = finished
    ? `<h2 class="result battleship-result">${t(winner ? 'battleship.victory' : 'battleship.defeat', { player: playerName(player) })}</h2>`
    : `<div class="battleship-battle-name">
        <strong>${playerName(player)}</strong>
        <span data-battleship-turn>${turnLabel}</span>
        <span data-battleship-cover hidden>${t('battleship.cover')}</span>
      </div>`;
  return `<section class="battleship-half${player ? ' top' : ''}${!active && !finished ? ' idle' : ''}" data-battle-side="${player}" aria-label="${playerName(player)}">
    <div class="battleship-waters">
      <p class="battleship-waters-label">
        <span data-battle-waters>${t('battleship.waters', { player: playerName(1 - player) })}</span>
        <span data-battle-private hidden>${t('battleship.ownWaters')}</span>
        <span data-battle-rival hidden>${t('battleship.rivalView')}</span>
      </p>
      <div data-battle-board>${renderBattleBoard(view, player, { shot })}</div>
    </div>
    <div class="player battleship-panel${active ? ' active' : ''}${finished ? ' finished' : ''}${winner ? ' winner' : ''}">
      ${summary}
      ${renderFleetStatus(view.boards[player])}
      ${
        view.options.peek && !finished
          ? `<button type="button" class="battleship-peek" aria-pressed="false" data-battleship-peek="${player}">${t('battleship.peek')}</button><span class="sr-only" data-peek-description role="status" aria-atomic="true"></span>`
          : ''
      }
    </div>
  </section>`;
}

export function renderBattleshipBattle(view, shot = null) {
  const finished = view.phase === 'finished';
  const opening = !view.boards.some((board) => board.shots.length);
  const message = shot ? shotMessage(shot) : opening ? t('battleship.tableNote') : '';
  const face = (player) => `<div class="battleship-message${player ? ' top' : ''}">
    <span data-battleship-message${finished ? ' class="sr-only"' : ''}${shot ? ` data-notice="${shot.result}"` : ''}${player ? ' aria-hidden="true"' : ' role="status"'}>${message}</span>
    ${finished ? `<button type="button" data-action="battleship-rematch" data-value="${player}">${t('battleship.playAgain')}</button>` : ''}
  </div>`;

  return `<div class="battleship-battle${finished ? ' finished' : ''}" aria-label="${gameById(gameIds.battleship).title}">
    ${renderHalf(view, 1, shot)}
    <div class="battleship-center">
      ${face(1)}
      ${renderGameOptionsTrigger({ compact: true })}
      ${face(0)}
    </div>
    ${renderHalf(view, 0, shot)}
  </div>`;
}
