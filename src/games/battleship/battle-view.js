import { renderReplayControls, renderResultDialog } from '../../game/shared-view.js';
import { renderGameOptionsTrigger } from '../../game/view.js';
import { formatNumber, t } from '../../i18n.js';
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

export function renderBattleBoard(view, player, { peek, shot, replaying, targetShot } = {}) {
  const { size } = view.options;
  const target = 1 - player;
  const board = peek ?? view.boards[target];
  const active = !peek && !replaying && view.turn === player && view.phase === 'battle';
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
      const targeted = targetShot?.player === player && targetShot.cell === cell;
      const color = peek ? target : player;
      const attrs = `class="battleship-cell${animated ? ' shot-flash' : ''}${targeted ? ' replay-shot-target' : ''}" style="${area}"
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

function renderHalf(view, player, shot, replay) {
  const replaying = Boolean(replay);
  const active = !replaying && view.turn === player;
  const finished = view.phase === 'finished';
  const turnLabel = active
    ? view.options.salvo
      ? t('battleship.salvoTurn', { count: view.shotsRemaining })
      : t('battleship.yourTurn')
    : '';
  const winner = finished && !replaying && view.winner === player;
  const status = replaying
    ? `<span>${t('replay.reviewing')}</span>`
    : finished
      ? `<button class="result-summary" data-action="show-result" data-i="${player}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
      : `<span data-battleship-turn>${turnLabel}</span>
        <span data-battleship-cover hidden>${t('battleship.cover')}</span>`;
  return `<section class="battleship-half${player ? ' top' : ''}${!active && !finished && !replaying ? ' idle' : ''}" data-battle-side="${player}" aria-label="${playerName(player)}">
    <div class="battleship-waters">
      <p class="battleship-waters-label">
        <span data-battle-waters>${t('battleship.waters', { player: playerName(1 - player) })}</span>
        <span data-battle-private hidden>${t('battleship.ownWaters')}</span>
        <span data-battle-rival hidden>${t('battleship.rivalView')}</span>
      </p>
      <div data-battle-board>${renderBattleBoard(view, player, { shot, replaying, targetShot: replay?.targetShot })}</div>
    </div>
    <div class="player battleship-panel${active ? ' active' : ''}${finished ? ' finished' : ''}${winner ? ' winner' : ''}">
      <div class="battleship-battle-name"><strong>${playerName(player)}</strong>${status}</div>
      ${renderFleetStatus(view.boards[player])}
      ${
        view.options.peek && !finished && !replaying
          ? `<button type="button" class="battleship-peek" aria-pressed="false" data-battleship-peek="${player}">${t('battleship.peek')}</button><span class="sr-only" data-peek-description role="status" aria-atomic="true"></span>`
          : ''
      }
    </div>
  </section>`;
}

export function renderBattleshipBattle(view, shot = null, replay = null) {
  const finished = view.phase === 'finished';
  const opening = !view.boards.some((board) => board.shots.length);
  const message = shot ? shotMessage(shot) : opening ? t('battleship.tableNote') : '';
  const face = (player) => `<div class="battleship-message${player ? ' top' : ''}">
    <span data-battleship-message${shot ? ` data-notice="${shot.result}"` : ''}${player ? ' aria-hidden="true"' : ' role="status"'}>${message}</span>
  </div>`;
  const center = replay
    ? renderReplayControls(replay)
    : finished
      ? ''
      : `<div class="battleship-center">
      ${face(1)}
      ${renderGameOptionsTrigger({ compact: true })}
      ${face(0)}
    </div>`;

  return `<div class="battleship-battle${replay ? ' replay-mode' : finished ? ' finished' : ''}" aria-label="${gameById(gameIds.battleship).title}">
    ${renderHalf(view, 1, shot, replay)}
    ${center}
    ${renderHalf(view, 0, shot, replay)}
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
    actions: [
      { action: 'view-final-board', label: t('game.viewFinalBoard') },
      { action: 'replay-open', label: t('replay.action') },
      { action: 'battleship-rematch', label: t('game.rematch') },
      { action: 'battleship-menu', label: t('common.menu') },
    ],
  }));
  return renderBattleshipBattle(view) + renderResultDialog(faces);
}
