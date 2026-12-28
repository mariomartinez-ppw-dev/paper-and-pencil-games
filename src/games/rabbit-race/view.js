import { renderDie, renderDieFrames } from '../../game/dice/view.js';
import { renderReplayControls, renderResultDialog } from '../../game/shared-view.js';
import { renderGameOptionsControl, renderOptionStateLabel } from '../../game/view.js';
import { displayPlayerName, formatNumber, t } from '../../i18n.js';
import { renderIllustratedRules } from '../../screens/rules.js';
import { escapeHtml } from '../../utils.js';
import { availableMoves, bushAllowance } from './Game.js';
import { difficulties } from './difficulty.js';
import bush from './art/arbusto.svg?raw';
import rabbit from './art/conejo.svg?raw';
import carrot from './art/zanahoria.svg?raw';
import { columns, goals, neighbors, pointCount, rows } from './board.js';

export const spacing = 40;
const width = columns * spacing;
const height = rows * spacing;

export function coordinates(point) {
  return [((point % columns) + 0.5) * spacing, (Math.floor(point / columns) + 0.5) * spacing];
}

function drawing(svg, size, x = 0, y = 0, cssClass = '') {
  return svg.replace(
    '<svg ',
    `<svg width="${size}" height="${size}" x="${x - size / 2}" y="${y - size / 2}" class="${cssClass}" aria-hidden="true" `,
  );
}

function segment(from, to, offset = 0, variation = 1) {
  const [x1, y1] = coordinates(Math.min(from, to));
  const [x2, y2] = coordinates(Math.max(from, to));
  const bend = (((from + to) % 7) - 3) * 0.34 * variation;
  return `M${x1 + offset} ${y1 + offset}Q${(x1 + x2) / 2 + offset + bend} ${(y1 + y2) / 2 + offset - bend} ${x2 + offset} ${y2 + offset}`;
}

function renderBoard(game, rolling, replaying) {
  let grid = '';
  let points = '';
  for (let point = 0; point < pointCount; point++) {
    const [x, y] = coordinates(point);
    if (game.bushes.includes(point)) {
      const owner = game.bushOwners[point];
      points += drawing(
        bush,
        34,
        x,
        y,
        owner === undefined ? '' : `rabbit-grown rabbit-side-${owner}`,
      );
      continue;
    }
    points += `<circle class="rabbit-point" cx="${x}" cy="${y}" r="1.8"/>`;
    grid += neighbors(point, game.bushes)
      .filter((next) => next > point)
      .map((next) => segment(point, next))
      .join('');
  }
  const paths = game.paths.map((path, side) => {
    const active =
      !game.done &&
      game.actions.at(-1)?.type === 'move' &&
      game.turn === side &&
      game.remaining < game.rolls[side];
    const start = active ? path.findLastIndex(({ turnStart }) => turnStart) : path.length;
    const draw = (edges, cssClass) =>
      edges.length
        ? `<path class="rabbit-trail ${cssClass}" d="${edges
            .map(({ from, to }) => segment(from, to, side ? 2.7 : -2.7, 1.5))
            .join('')}"/>`
        : '';
    return `<g class="rabbit-side-${side}">${draw(path.slice(0, start), '')}${draw(path.slice(start), 'current')}</g>`;
  });
  const targets = goals.map((goal, side) => {
    const [x, y] = coordinates(goal);
    const occupied = game.positions.includes(goal);
    return `<g class="rabbit-side-${side}"><circle class="rabbit-goal" cx="${x}" cy="${y}" r="16"/>
       <g transform="translate(${x + (occupied ? (side ? 11 : -11) : 0)} ${y}) rotate(${side * 180})">
        ${drawing(carrot, occupied ? 19 : 28)}
       </g>
      </g>`;
  });
  const moves = (rolling || replaying ? [] : availableMoves(game)).map((point) => {
    const [x, y] = coordinates(point);
    return `<circle class="rabbit-legal" data-rabbit-point="${point}" cx="${x}" cy="${y}" r="10.5"/>`;
  });
  const tokens = [1 - game.turn, game.turn].map((side) => {
    const point = game.positions[side];
    const [x, y] = coordinates(point);
    const shared = game.positions[0] === game.positions[1];
    const offset = shared ? (side ? 8 : -8) : 0;
    return `<g class="rabbit-side-${side}" data-rabbit-token="${side}" transform="translate(${x + offset} ${y}) rotate(${side * 180})">
      <rect x="-15" y="-19" width="30" height="38" fill="transparent"/>
      ${drawing(rabbit, 29, 0, -3)}
    </g>`;
  });
  let placement = '';
  if (game.phase === 'bush' && !rolling && !replaying) {
    const [x, y] = coordinates(game.preview ?? game.positions[game.turn]);
    const preview =
      game.preview === null
        ? ''
        : `<circle class="rabbit-legal" cx="${x}" cy="${y}" r="18"/>${drawing(bush, 34, x, y, 'rabbit-grown rabbit-preview')}`;
    placement = `<g class="rabbit-side-${game.turn}">${preview}
      <circle class="rabbit-bush-cursor" data-rabbit-bush-cursor="${game.preview ?? game.positions[game.turn]}" cx="${x}" cy="${y}" r="18"/>
    </g>`;
  }
  return `<svg class="rabbit-board" data-rabbit-board viewBox="0 0 ${width} ${height}" tabindex="${game.done || replaying ? '-1' : '0'}" role="group" aria-label="${t(game.phase === 'bush' ? 'rabbit.bushBoard' : 'rabbit.board')}">
    <rect class="rabbit-paper" x="0.7" y="0.7" width="${width - 1.4}" height="${height - 1.4}"/>
    <path class="rabbit-grid" d="${grid}"/>${paths.join('')}${points}${targets.join('')}
    <g class="rabbit-side-${game.turn}">${moves.join('')}</g>${placement}${tokens.join('')}
  </svg>`;
}

function renderPanel(game, side, rolling, replaying) {
  const active = !game.done && game.turn === side;
  const name = escapeHtml(displayPlayerName(game.players[side]));
  const result = game.winner === null ? 'draw' : game.winner === side ? 'win' : 'loss';
  const rollingHere = active && rolling;
  const value = game.rolls[side];
  const showDie = value > 0 && !(active && game.phase === 'roll');
  const pips = active ? game.remaining : value;
  let status = t('game.waiting');
  if (game.done) status = t(`game.result.${result}`);
  else if (rollingHere) status = t('rabbit.rolling');
  else if (active && game.phase === 'choose') status = t('rabbit.rolledOne');
  else if (active && game.phase === 'bush') {
    const key = game.bushNotice ?? (game.preview === null ? 'pickBush' : 'previewBush');
    status = t(`rabbit.${key}`);
  } else if (active && game.phase === 'handover') status = t('rabbit.turnComplete');
  else if (active && game.phase === 'move') {
    status = t(game.remaining === 1 ? 'rabbit.oneMove' : 'rabbit.moves', {
      count: formatNumber(game.remaining),
    });
  } else if (active) status = t('game.yourTurn');
  const rollButton =
    active && !replaying && game.phase === 'roll'
      ? `<button type="button" class="rabbit-roll-control" data-action="rabbit-race-roll">${t('rabbit.roll')}</button>`
      : '';
  const button = (action, key, attrs = '') =>
    `<button type="button" data-action="rabbit-race-${action}" ${attrs}>${t(`rabbit.${key}`)}</button>`;
  const bushActions =
    active && !rolling && !replaying && game.phase === 'choose'
      ? button('choose-move', 'moveOne') + button('choose-bush', 'drawBush')
      : active && !rolling && !replaying && game.phase === 'bush'
        ? button('confirm-bush', 'confirmBush', game.preview === null ? 'disabled' : '') +
          button('back-bush', 'back')
        : '';
  const ring = `<svg class="rabbit-one-ring" viewBox="0 0 50 50" aria-hidden="true"><path d="M8 9C17 2 32 3 43 11S46 38 33 44 8 44 4 30 7 8 20 5"/></svg>`;
  const die = rollingHere
    ? `<button type="button" class="rabbit-roll-control rabbit-skip-roll" data-action="rabbit-race-skip-roll" aria-label="${t('rabbit.skipRoll')}">${renderDieFrames()}</button>`
    : showDie
      ? `<span class="rabbit-die">${renderDie(value, { pips })}${active && game.phase === 'choose' ? ring : ''}</span>`
      : '';
  const results =
    game.done && !replaying
      ? `<button type="button" data-action="show-result" data-i="${side}">${t('game.over')}</button>`
      : '';
  const stock = game.drawBushes ? renderBushStock(game.bushesLeft[side]) : '';
  return `<section class="player rabbit-panel rabbit-side-${side} ${side ? 'top' : 'bottom'}${active ? ' active' : ''}" aria-label="${name}">
    <div class="rabbit-player-copy"><div class="rabbit-identity">${drawing(rabbit, 28)}
      <div><strong>${name}</strong>
      <div role="status">${active && game.lastTurn ? `<b>${t('rabbit.lastTurn')}</b> · ` : ''}${status}</div></div>
    </div>${stock}</div>
    <div class="rabbit-die-slot">${die}${rollButton}${bushActions ? `<div class="rabbit-bush-actions">${bushActions}</div>` : ''}${results}</div>
  </section>`;
}

function renderBushStock(left) {
  const stock = Array.from({ length: bushAllowance }, (_, index) => {
    const used = index >= left;
    return `<span class="rabbit-bush-token${used ? ' used' : ''}">${drawing(bush, 19)}${used ? '<span class="rabbit-bush-strike"></span>' : ''}</span>`;
  }).join('');
  return `<div class="rabbit-bush-stock" role="img" aria-label="${t('rabbit.bushStock', { count: formatNumber(left) })}">${stock}</div>`;
}

export function rabbitDialogOptions(options, { fromMenu = false, faceTop = false } = {}) {
  return {
    gameId: 'rabbit-race',
    fromMenu,
    faceTop,
    matchSection: fromMenu
      ? {
          id: 'rabbit-next-game',
          title: 'rabbit.nextGame',
          controls: `<div class="rabbit-entry-options">${renderPaths(options.difficulty)}${renderBushOption(options.drawBushes)}</div>`,
        }
      : undefined,
  };
}

export function renderGame(game, settings, { rolling = false, replay = null, activeGames } = {}) {
  const controls = replay
    ? renderReplayControls(replay, { placement: 'center' })
    : game.done
      ? renderResultDialog(
          game.players.map((_, index) => ({
            index,
            resultKey: game.winner === null ? 'draw' : game.winner === index ? 'win' : 'loss',
          })),
          {
            canReplay: game.actions.some(({ type }) => type === 'move' || type === 'bush'),
            rematchAction: 'rabbit-race-rematch',
            menuAction: 'rabbit-race-menu',
          },
        )
      : renderGameOptionsControl(settings, {
          ...rabbitDialogOptions(game, { faceTop: game.turn === 1 }),
          activeGames,
        });
  return `<div class="game rabbit-race${game.drawBushes ? ' rabbit-with-bushes' : ''}${replay ? ' rabbit-replay' : ''}">
    ${renderPanel(game, 1, rolling, replay)}
    <div class="rabbit-board-area">${renderBoard(game, rolling, replay)}</div>
    ${renderPanel(game, 0, rolling, replay)}
    <div class="rabbit-controls">${controls}</div>
  </div>`;
}

export function renderPaths(difficulty) {
  const choices = difficulties
    .map(
      (level) =>
        `<label><input class="sr-only" type="radio" name="rabbit-paths" value="${level}" data-action="rabbit-race-difficulty"${level === difficulty ? ' checked' : ''}><span>${t(`rabbit.paths.${level}`)}</span></label>`,
    )
    .join('');
  return `<fieldset class="rabbit-paths"><legend>${t('rabbit.paths')}</legend><div>${choices}</div></fieldset>`;
}

export function renderBushOption(enabled) {
  return `<button type="button" data-action="rabbit-race-toggle-bushes" aria-pressed="${enabled}">${renderOptionStateLabel('rabbit.drawBushes', enabled)}</button>`;
}

export function renderRabbitRules(drawBushes) {
  const diagram = (content) =>
    `<svg class="rabbit-rule-diagram" viewBox="0 0 120 90" aria-hidden="true">${content}</svg>`;
  const grid =
    '<path class="rabbit-grid" d="M12 25Q61 24 108 25M12 50Q60 51 108 50M12 75Q60 75 108 75M12 25Q11 50 12 75M44 25Q43 50 44 75M76 25Q77 50 76 75M108 25Q109 50 108 75"/>';
  const hop = diagram(`${grid}
    <path class="rabbit-rule-path" d="M12 75Q29 75 44 75Q43 62 44 50Q60 50 76 50"/>
    ${drawing(rabbit, 32, 76, 43)}${drawing(bush, 28, 44, 24)}`);
  const win =
    diagram(`<path class="rabbit-rule-path" stroke-dasharray="1 8" d="M12 57Q40 56 80 57"/>
    ${drawing(rabbit, 37, 64, 45)}${drawing(carrot, 36, 89, 48)}`);
  const cards = [
    ['roll', renderDie(4)],
    ['hop', hop],
    ...(drawBushes
      ? [['one', `<div class="rabbit-rule-one">${renderDie(1)}${drawing(bush, 40)}</div>`]]
      : []),
    ['win', win],
  ];
  return `<div class="rabbit-rules">${renderIllustratedRules({
    objective: t('rabbit.rules.objective'),
    menuAction: 'rabbit-race-menu',
    steps: cards.map(([key, illustration], index) => ({
      title: `${formatNumber(index + 1)}. ${t(`rabbit.rules.${key}.title`)}`,
      body: t(`rabbit.rules.${key}.body`),
      illustration,
    })),
  })}</div>`;
}
