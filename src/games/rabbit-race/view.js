import { renderDie, renderDieFrames } from '../../game/dice/view.js';
import {
  renderColorSelector,
  renderReplayControls,
  renderResultDialog,
} from '../../game/shared-view.js';
import {
  activeBorderStyle,
  renderGameOptionsControl,
  renderOptionChoices,
  renderOptionStateLabel,
} from '../../game/view.js';
import { displayPlayerName, formatNumber, t } from '../../i18n.js';
import { renderIllustratedRules } from '../../screens/rules.js';
import { escapeHtml } from '../../utils.js';
import { availableMoves, bushAllowance, bushPlacement } from './Game.js';
import { difficulties } from './difficulty.js';
import bush from './art/arbusto.svg?raw';
import { rabbit } from './art/conejo.js';
import carrot from './art/zanahoria.svg?raw';
import { columns, goals, neighbors, pointCount, rows } from './board.js';

export const spacing = 40;
const width = columns * spacing;
const height = rows * spacing;
const boardInset = 30;
const colorAction = 'rabbit-race-toggle-color';
const colorAttribute = 'data-rabbit-game-color';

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

function tokenPosition(game, side) {
  const point = game.positions[side];
  const [x, y] = coordinates(point);
  const shared = game.positions[0] === game.positions[1];
  const onGoal = goals.includes(point);
  // Give the rabbits room beside the goal marker while keeping it on the node.
  const offsetX = onGoal ? (point === goals[0] ? -22 : 22) : shared ? (side ? 8 : -8) : 0;
  const offsetY = onGoal && shared ? (side ? 12 : -12) : 0;
  return [x + offsetX, y + offsetY];
}

function renderBoard(game, replaying, drawnBush, hop) {
  const moveFrom = game.positions[game.turn];
  const destinations = replaying ? [] : availableMoves(game);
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
        owner === undefined
          ? 'rabbit-map-bush'
          : `rabbit-grown rabbit-side-${owner}${point === drawnBush ? ' rabbit-just-drawn' : ''}`,
      );
      continue;
    }
    points += `<circle class="rabbit-point" cx="${x}" cy="${y}" r="2"/>`;
    grid += neighbors(point, game.bushes)
      .filter(
        (next) =>
          next > point &&
          !(point === moveFrom && destinations.includes(next)) &&
          !(next === moveFrom && destinations.includes(point)),
      )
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
    return `<g transform="translate(${x} ${y}) rotate(${side * 180})">
      <path class="rabbit-goal" d="M14 0C14 8 8 14 0 14S-15 8-14 0-8-14 0-14 14-8 14 0Z"/>
      ${drawing(carrot, 28)}
    </g>`;
  });
  const moves = destinations.map((point) => {
    const [x, y] = coordinates(point);
    return `<path class="rabbit-guide" d="${segment(moveFrom, point)}"/>
      <circle class="rabbit-legal" data-rabbit-point="${point}" cx="${x}" cy="${y}" r="8"/>`;
  });
  const tokens = [1 - game.turn, game.turn].map((side) => {
    const [x, y] = tokenPosition(game, side);
    let motion = '';
    if (hop?.previous.turn === side) {
      const [fromX, fromY] = tokenPosition(hop.previous, side);
      const dx = fromX - x;
      const dy = fromY - y;
      const lift = side ? 5 : -5;
      const vertical = Math.abs(dy) > Math.abs(dx);
      const midX = dx / 2 + (vertical ? lift : 0);
      const midY = dy / 2 + (vertical ? 0 : lift);
      const elapsed = performance.now() - hop.startedAt;
      motion = ` class="rabbit-hopping" style="--hop-start:${dx}px,${dy}px;--hop-middle:${midX}px,${midY}px;--hop-delay:${-elapsed}ms"`;
    }
    return `<g class="rabbit-token-side-${side}" data-rabbit-token="${side}" transform="translate(${x} ${y})">
      <rect x="-15" y="-19" width="30" height="38" fill="transparent" transform="rotate(${side * 180})"/>
      <g${motion}><g transform="rotate(${side * 180})">${drawing(rabbit, 29, 0, -3)}</g></g>
    </g>`;
  });
  const placement =
    game.phase === 'bush' && !replaying
      ? `<g class="rabbit-preview rabbit-side-${game.turn}" data-rabbit-bush-preview
          ${game.preview === null ? 'style="display:none"' : bushPreviewAttributes(game.preview, game.turn)}>
          <circle class="rabbit-preview-ring" r="11"/>
          <path class="rabbit-preview-leader" d="M0 -22V-11"/>
          <g transform="translate(0 -33)">
            ${drawing(bush, 34)}
            <path class="rabbit-preview-cross" d="M-12 -11L12 10M12 -11L-12 10"/>
          </g>
        </g>`
      : '';
  return `<svg class="rabbit-board" data-rabbit-board viewBox="0 ${-boardInset} ${width} ${height + 2 * boardInset}" tabindex="${game.done || replaying ? '-1' : '0'}" role="group" aria-label="${t(game.phase === 'bush' ? 'rabbit.bushBoard' : 'rabbit.board')}">
    <rect class="rabbit-paper" x="0.7" y="0.7" width="${width - 1.4}" height="${height - 1.4}"/>
    <path class="rabbit-grid" d="${grid}"/>${paths.join('')}${points}${targets.join('')}
    ${game.drawBushes ? renderBushStock(game, 1) + renderBushStock(game, 0) : ''}
    <g class="rabbit-side-${game.turn}">${moves.join('')}</g>${tokens.join('')}${placement}
  </svg>`;
}

function bushPreviewTransform(point, side) {
  return `translate(${coordinates(point).join(' ')}) rotate(${side * 180})`;
}

function bushPreviewAttributes(point, side) {
  return `transform="${bushPreviewTransform(point, side)}"`;
}

export function showBushPreview(board, game, point, selected = false) {
  const preview = board.querySelector('[data-rabbit-bush-preview]');
  if (!preview) return;
  const placement = point === null ? null : bushPlacement(game, point);
  const invalid = placement !== null && placement !== 'ok';
  preview.style.display = point === null ? 'none' : '';
  preview.classList.toggle('invalid', invalid);
  if (point !== null) preview.setAttribute('transform', bushPreviewTransform(point, game.turn));
  const surface = board.closest('.rabbit-race');
  const status = surface.querySelector('[data-rabbit-bush-status]');
  status.textContent = t(
    `rabbit.${invalid ? placement : point === null ? (game.bushNotice ?? 'pickBush') : 'previewBush'}`,
  );
  surface.querySelector('[data-action="rabbit-race-confirm-bush"]').disabled =
    !selected || point === null || invalid;
}

function renderPanel(game, side, replaying, colorSide, rolling) {
  const active = !game.done && game.turn === side;
  const name = escapeHtml(displayPlayerName(game.players[side]));
  const value = game.rolls[side];
  const replayTurn = replaying && game.turn === side;
  const showDie =
    value > 0 &&
    ((active && ['move', 'choose'].includes(game.phase)) ||
      (replayTurn && ['bush', 'handover', 'finished'].includes(game.phase)));
  const pips = replaying && game.remaining === 0 ? value : game.remaining;
  const revealing = active && rolling;
  let status = t('game.waiting');
  if (game.done) status = t('replay.reviewing');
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
    active && !replaying && game.phase === 'choose'
      ? button('choose-move', 'move') + button('choose-bush', 'drawBush')
      : active && !replaying && game.phase === 'bush'
        ? button('confirm-bush', 'confirmBush', game.preview === null ? 'disabled' : '') +
          button('back-bush', 'back')
        : '';
  const die = showDie
    ? `<span class="rabbit-die">
        <span${revealing ? ' hidden' : ''}${replaying ? ` role="img" aria-label="${t('rabbit.replayRoll', { count: formatNumber(value) })}"` : ''} data-rabbit-die-result>${renderDie(value, { pips })}</span>
        ${revealing ? `<button type="button" class="rabbit-reveal-roll" data-action="rabbit-race-reveal-roll" aria-label="${t('rabbit.revealRoll')}">${renderDieFrames()}</button>` : ''}
      </span>`
    : '';
  const results =
    game.done && !replaying
      ? `<button type="button" class="result-summary" data-action="show-result" data-i="${side}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
      : '';
  const activeStyle = active ? ` style="${activeBorderStyle(game.players[side].color)}"` : '';
  const selectorId = `rabbit-color-selector-${side}`;
  const selectorOpen = !replaying && !game.done && colorSide === side;
  const chip = '<span class="chip rabbit-player-dot" aria-hidden="true"></span>';
  const colorControl =
    game.done || replaying
      ? chip
      : `<button type="button" class="color-trigger" data-action="${colorAction}" data-i="${side}" aria-expanded="${selectorOpen}" aria-controls="${selectorId}" aria-label="${t('game.changeColor', { player: name })}">${chip}</button>`;
  const selector = selectorOpen
    ? renderColorSelector({
        game,
        index: side,
        id: selectorId,
        toggleAction: colorAction,
        colorDataAttribute: colorAttribute,
      })
    : '';
  const bushStatus = active && game.phase === 'bush' ? ' data-rabbit-bush-status' : '';
  return `<section class="player rabbit-panel rabbit-side-${side} ${side ? 'top' : 'bottom'}${active ? ' active' : ''}${selectorOpen ? ' color-open' : ''}" aria-label="${name}"${activeStyle}${replayTurn ? ' data-rabbit-replay-turn' : ''}>
    ${colorControl}
    <div class="rabbit-player-info">
      <strong>${name}</strong>
      ${
        results ||
        `<div role="status">
        ${revealing ? `<span data-rabbit-rolling-status>${t('rabbit.rolling')}</span>` : ''}
        <span${bushStatus}${revealing ? ' data-rabbit-roll-status hidden' : ''}>${status}</span>
      </div>`
      }
    </div>
    <div class="rabbit-die-slot">
      ${die}${rollButton}
      ${bushActions ? `<div class="rabbit-bush-actions"${revealing ? ' hidden' : ''}>${bushActions}</div>` : ''}
    </div>
    ${selector}
  </section>`;
}

function renderBushStock(game, side) {
  const left = game.bushesLeft[side];
  const stock = Array.from({ length: bushAllowance }, (_, index) => {
    const x = 11 + 21 * index;
    const spent = index >= left;
    const icon = drawing(bush, 19, x, 0, spent ? 'rabbit-bush-spent' : '');
    return spent ? `${icon}<path class="rabbit-bush-strike" d="M${x - 8} 5l16 -10"/>` : icon;
  }).join('');
  return `<g class="rabbit-bush-stock" transform="translate(${side ? width - 6 : 6} ${side ? -9 : height + 9}) rotate(${side * 180})" role="img" aria-label="${t('rabbit.bushStock', { count: formatNumber(left) })}">${stock}</g>`;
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
          controls: `${renderPaths(options.difficulty)}${renderBushOption(options.drawBushes)}`,
        }
      : undefined,
  };
}

export function renderGame(
  game,
  settings,
  { replay = null, activeGames, drawnBush, colorSide, hop, rolling = false } = {},
) {
  const inkStyle = game.players.map(({ color }, side) => `--rabbit-ink-${side}:${color}`).join(';');
  const controls = replay
    ? ''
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
          compact: true,
        });
  return `<div class="game rabbit-race${replay ? ' replay-mode' : ''}" style="${inkStyle}">
    ${renderPanel(game, 1, replay, colorSide, rolling)}
    <div class="rabbit-board-area${replay ? ' boardwrap' : ''}">
      ${renderBoard(game, replay, drawnBush, hop)}
      ${replay ? renderReplayControls(replay) : ''}
    </div>
    ${renderPanel(game, 0, replay, colorSide, rolling)}
    ${replay ? '' : game.done ? controls : `<div class="rabbit-controls">${controls}</div>`}
  </div>`;
}

export function renderPaths(difficulty) {
  return renderOptionChoices({
    name: 'rabbit-paths',
    label: t('rabbit.paths'),
    selected: difficulty,
    choices: difficulties.map((value) => ({ value, text: t(`rabbit.paths.${value}`) })),
  });
}

export function renderBushOption(enabled) {
  return `<button type="button" data-action="rabbit-race-toggle-bushes" aria-pressed="${enabled}">${renderOptionStateLabel('rabbit.drawBushes', enabled)}</button>`;
}

export function renderRabbitRules(drawBushes) {
  const diagram = (content) =>
    `<svg class="rabbit-rule-diagram" viewBox="0 0 120 90" aria-hidden="true">${content}</svg>`;
  const grid =
    '<path class="rabbit-grid" d="M76 25Q92 24 108 25M12 50Q60 51 108 50M12 75Q60 75 108 75M12 25Q11 50 12 75M44 50Q43.5 62.5 44 75M76 25Q77 50 76 75M108 25Q109 50 108 75"/>';
  const hopPoints = [25, 50, 75]
    .flatMap((y) => [12, 44, 76, 108].map((x) => [x, y]))
    .filter(([x, y]) => x !== 44 || y !== 25)
    .map(([x, y]) => `<circle class="rabbit-point" cx="${x}" cy="${y}" r="2"/>`)
    .join('');
  const hop = diagram(
    `${grid}${hopPoints}${drawing(rabbit, 32, 76, 43, 'rabbit-rule-piece')}${drawing(bush, 28, 44, 24, 'rabbit-map-bush')}`,
  );
  const win =
    diagram(`<path class="rabbit-rule-path" stroke-dasharray="1 8" d="M12 57Q40 56 80 57"/>
    ${drawing(rabbit, 37, 64, 45, 'rabbit-rule-piece')}${drawing(carrot, 36, 89, 48)}`);
  const cards = [
    ['roll', renderDie(4)],
    ['hop', hop],
    ...(drawBushes
      ? [
          [
            'one',
            `<div class="rabbit-rule-one">${renderDie(1)}${drawing(bush, 40, 0, 0, 'rabbit-map-bush')}</div>`,
          ],
        ]
      : []),
    ['win', win],
  ];
  return renderIllustratedRules({
    className: 'rabbit-rules',
    objective: t('rabbit.rules.objective'),
    menuAction: 'rabbit-race-menu',
    steps: cards.map(([key, illustration], index) => ({
      title: `${formatNumber(index + 1)}. ${t(`rabbit.rules.${key}.title`)}`,
      body: t(`rabbit.rules.${key}.body`),
      illustration,
    })),
  });
}
