import { renderReplayControls, renderResultDialog } from '../../game/shared-view.js';
import { pencilStrokeAttributes } from '../../game/stroke.js';
import { renderGameOptionsTrigger } from '../../game/view.js';
import { displayPlayerName, formatNumber, t } from '../../i18n.js';
import { escapeHtml } from '../../utils.js';
import { gameById, gameIds } from '../registry.js';
import {
  boardCoordinate,
  hitStrokes,
  renderBoard,
  renderShip,
  shipDrawing,
  shipOrientation,
} from './board-view.js';
import { shipProfile } from './ship-profiles.js';

const playerName = (view, side) =>
  view.players?.[side]
    ? escapeHtml(displayPlayerName(view.players[side]))
    : t('battleship.player', { number: side + 1 });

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
  if (shot.result === 'miss') {
    return '<svg class="battleship-miss" aria-hidden="true" viewBox="0 0 100 100"><path d="M6 50C4 22 26 4 48 5C73 0 96 20 95 47C100 73 77 94 53 95C26 99 8 77 6 50Z"/></svg>';
  }
  return `<svg class="battleship-hit" aria-hidden="true" viewBox="6 6 28 28" fill="none" ${pencilStrokeAttributes}>${hitStrokes.map((stroke) => `<path data-shot-stroke d="${stroke}"/>`).join('')}</svg>`;
}

export function renderBattleBoard(view, player, { peek, replaying, targetShot, drawing } = {}) {
  const { size } = view.options;
  const target = 1 - player;
  const board = peek ?? view.boards[target];
  const active =
    !peek && !replaying && !drawing?.locked && view.turn === player && view.phase === 'battle';
  const hits = new Map(board.shots.map((shot) => [shot.cell, shot]));
  const sunk = new Map(
    board.shots.filter(({ result }) => result === 'sunk').map(({ shipId, cell }) => [shipId, cell]),
  );
  const visibleShips = peek
    ? board.revealedShips
    : board.revealedShips.filter(({ id }) => sunk.has(id));
  const occupied = new Map();
  const ships = visibleShips
    .map((ship) => {
      const orientation = shipOrientation(size, ship.cells);
      const sunkAt = sunk.get(ship.id);
      for (const cell of ship.cells)
        occupied.set(cell, { orientation, sunk: sunkAt !== undefined });
      return renderShip(size, ship, { sunkAt });
    })
    .join('');
  const label = t(peek ? 'battleship.ownWaters' : 'battleship.waters', {
    player: playerName(view, target),
  });

  return renderBoard(
    size,
    label,
    (cell, coord, area) => {
      const recorded = hits.get(cell);
      const ship = occupied.get(cell);
      const targeted = targetShot?.player === player && targetShot.cell === cell;
      const color = peek ? target : player;
      const attrs = `class="battleship-cell${targeted ? ' replay-shot-target' : ''}" style="${area}"
      data-battle-cell="${cell}" data-shot-ink="${color}"${ship ? ` data-ship-orientation="${ship.orientation}"` : ''}${recorded ? ` data-shot-result="${recorded.result}" data-shot-cell="${cell}"` : ''}`;
      const description =
        ship?.sunk && recorded?.result !== 'sunk'
          ? `${coord}, ${t('battleship.shipSunk')}`
          : recorded
            ? `${coord}, ${shotMessage(recorded)}`
            : coord;
      const mark = shotMark(recorded);
      if (active && !recorded && !drawing?.queuedCells?.has(cell)) {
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
      return `<li class="battleship-ship${sunk ? ' sunk' : ''}" style="--ship-length:${length}" title="${label}" aria-label="${label}">${shipDrawing(id, length, true, { sunk })}</li>`;
    })
    .join('');
  return `<ul class="battleship-fleet-status" aria-label="${t('battleship.fleetStatus')}">${items}</ul>`;
}

function renderHalf(view, player, replay, drawing) {
  const replaying = Boolean(replay);
  const finished = view.phase === 'finished';
  const active = !finished && !replaying && view.turn === player;
  const turnLabel = active
    ? view.options.salvo
      ? t('battleship.salvoTurn', { count: view.shotsRemaining })
      : t('battleship.yourTurn')
    : '';
  const winner = finished && !replaying && view.winner === player;
  const status = replaying
    ? `<span>${t('replay.reviewing')}</span>`
    : finished
      ? drawing
        ? ''
        : `<button class="result-summary" data-action="show-result" data-i="${player}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
      : `<span data-battleship-turn>${turnLabel}</span>
        <span data-battleship-cover hidden>${t('battleship.cover')}</span>`;
  return `<section class="battleship-half${player ? ' top' : ''}${!active && !finished && !replaying ? ' idle' : ''}" data-battle-side="${player}" aria-label="${playerName(view, player)}">
    <div class="battleship-waters">
      <p class="battleship-waters-label">
        <span data-battle-waters>${t('battleship.waters', { player: playerName(view, 1 - player) })}</span>
        <span data-battle-private hidden>${t('battleship.ownWaters')}</span>
        <span data-battle-rival hidden>${t('battleship.rivalView')}</span>
        <span data-aim-coordinate aria-hidden="true"></span>
      </p>
      <div data-battle-board>${renderBattleBoard(view, player, { replaying, drawing, targetShot: replay?.targetShot })}</div>
    </div>
    <div class="player battleship-panel${active ? ' active' : ''}${finished ? ' finished' : ''}${winner ? ' winner' : ''}">
      <div class="battleship-battle-name"><strong>${playerName(view, player)}</strong>${status}</div>
      ${renderFleetStatus(view.boards[player])}
      ${
        view.options.peek && !finished && !replaying
          ? `<button type="button" class="battleship-peek" aria-pressed="false" data-battleship-peek="${player}"${drawing ? ' disabled' : ''}>${t('battleship.peek')}</button><span class="sr-only" data-peek-description role="status" aria-atomic="true"></span>`
          : ''
      }
    </div>
  </section>`;
}

export function renderBattleshipBattle(view, shot = null, replay = null, drawing = null) {
  const finished = view.phase === 'finished';
  const opening = !view.boards.some((board) => board.shots.length);
  const message = shot ? shotMessage(shot) : opening ? t('battleship.tableNote') : '';
  const noticeShip = () =>
    shot?.result === 'sunk'
      ? ` <span class="battleship-notice-ship" data-shot-ink="${1 - shot.player}" aria-hidden="true">${shipProfile(shot.shipId, 'detail')}</span>`
      : '';
  const face = (player) => `<div class="battleship-message${player ? ' top' : ''}">
    <span data-battleship-message${shot ? ` data-notice="${shot.result}"` : ''}${player ? ' aria-hidden="true"' : ' role="status"'}>${message}${noticeShip()}</span>
  </div>`;
  const center = replay
    ? renderReplayControls(replay, { placement: 'center' })
    : finished
      ? ''
      : `<div class="battleship-center">
      ${face(1)}
      ${renderGameOptionsTrigger({ compact: true })}
      ${face(0)}
    </div>`;

  return `<div class="battleship-battle${replay ? ' replay-mode' : finished ? ' finished' : ''}" aria-label="${gameById(gameIds.battleship).title}">
    ${renderHalf(view, 1, replay, drawing)}
    ${center}
    ${renderHalf(view, 0, replay, drawing)}
  </div>`;
}

export function renderBattleshipGameOver(view) {
  const shipsAfloat = view.boards.map((board) => board.fleet.filter((ship) => !ship.sunk).length);
  const faces = [1, 0].map((index) => ({
    index,
    resultKey: view.winner === index ? 'win' : 'loss',
    scores: [
      { label: t('battleship.yourShipsAfloat'), value: formatNumber(shipsAfloat[index]) },
      { label: t('battleship.rivalShipsAfloat'), value: formatNumber(shipsAfloat[1 - index]) },
    ],
  }));
  return (
    renderBattleshipBattle(view) +
    renderResultDialog(faces, {
      canReplay: true,
      rematchAction: 'battleship-rematch',
      menuAction: 'battleship-menu',
    })
  );
}
