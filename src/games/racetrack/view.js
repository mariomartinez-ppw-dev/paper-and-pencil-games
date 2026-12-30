import {
  renderPlayerPanel,
  renderReplayControls,
  renderResultDialog,
  turnCueAttributes,
} from '../../game/shared-view.js';
import { renderGameOptionsControl } from '../../game/view.js';
import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { renderRankedPlayers } from '../../screens/players.js';
import { renderIllustratedRules } from '../../screens/rules.js';
import { rankMatchPlayers, matchPlayerStats } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';
import { gameIds } from '../registry.js';
import { difference, samePoint, staysOnTrack } from './geometry.js';
import { legalMoves, wouldCrashNextTurn } from './Game.js';

const inset = 0.25;
const points = (polygon) => polygon.map((point) => point.join(',')).join(' ');
const polygonPath = (polygon) => `M${points(polygon)}Z`;

const stopped = [0, 0];
const addVelocity = ([x, y], [dx, dy]) => [x + dx, y + dy];

function turnReminder(game, track, canRepeat) {
  if (game.done) return '';
  const lastTurn = game.cars[1 - game.turn].finish !== null ? t('race.lastTurn') : '';

  let velocity = stopped;
  let rival = track.starts[1 - game.turn];
  let hasMoved = false;
  for (const { player, from, to } of game.moves) {
    if (player !== game.turn) {
      if (to) rival = to;
      continue;
    }
    if (to && canRepeat && !samePoint(velocity, stopped)) {
      const repeat = addVelocity(from, velocity);
      if (!samePoint(repeat, rival) && staysOnTrack(track, from, repeat)) return lastTurn;
    }
    hasMoved ||= Boolean(to);
    velocity = to ? difference(to, from) : stopped;
  }
  if (!hasMoved) return t('race.help.start');
  return canRepeat ? t('race.help.repeat') : lastTurn;
}

function renderBoardMessage(game, track, notice, canRepeat, hasWarning) {
  if (game.replaying) return '';
  const text = notice?.players.map((index) =>
    t('race.crash', { player: displayPlayerName(game.players[index]) }),
  );
  if (notice?.next !== null && notice?.next !== undefined) {
    text.push(t('race.next', { player: displayPlayerName(game.players[notice.next]) }));
  }
  const reminder = turnReminder(game, track, canRepeat);
  if (!text?.length && !reminder && !hasWarning) return '';
  const faces = [1, 0]
    .map((index) => {
      const crash = text?.length
        ? `<div class="race-notice" data-race-notice${index ? ' aria-hidden="true"' : ' role="status"'}>${text.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}</div>`
        : '';
      const help =
        reminder && index === game.turn ? `<p class="race-help">${escapeHtml(reminder)}</p>` : '';
      const warning =
        hasWarning && index === game.turn
          ? `<p class="race-warning" role="status">${escapeHtml(t('race.warning'))}</p>`
          : '';
      return `<div class="race-message ${index ? 'top' : 'bottom'}">${crash}${help}${warning}</div>`;
    })
    .join('');
  return `<div class="race-messages">${faces}</div>`;
}

function renderBoard(game, notice) {
  const { track } = game;
  const [width, height] = track.size;
  const boundsWidth = width + 2 * inset;
  const boundsHeight = height + 2 * inset;
  const [finishStart, finishEnd] = track.finish.line;
  const finishMiddle = finishStart.map((value, index) => (value + finishEnd[index]) / 2);
  const direction = Math.atan2(track.finish.forward[1], track.finish.forward[0]) * (180 / Math.PI);
  const [gateX, gateY] = difference(finishEnd, finishStart);
  const gateLength = Math.hypot(gateX, gateY);
  const labelX = finishEnd[0] + (0.35 * gateX) / gateLength;
  const labelY = finishEnd[1] + (0.35 * gateY) / gateLength + 0.12;
  const labelAnchor = gateX === 0 ? 'middle' : gateX > 0 ? 'start' : 'end';
  const grid = [
    ...Array.from({ length: width - 1 }, (_, index) => `M${index + 1} 0v${height}`),
    ...Array.from({ length: height - 1 }, (_, index) => `M0 ${index + 1}h${width}`),
  ].join('');
  const surface = polygonPath(track.outer) + polygonPath(track.inner);
  const crashMarkers = [];
  const paths = game.moves
    .map(({ from, to, player }) => {
      if (!to) {
        const [x, y] = from;
        crashMarkers.push(
          `<g data-race-crash-marker transform="translate(${x + 0.31} ${y - 0.29})" style="--race-color:${game.players[player].color}"><path class="race-crash-outline" d="M-.15-.15l.3.3m0-.3-.3.3"/><path class="race-crash-mark" d="M-.15-.15l.3.3m0-.3-.3.3"/></g>`,
        );
        return '';
      }
      return `<g style="--race-color:${game.players[player].color}"><path class="race-trail" d="M${from}L${to}"/><circle class="race-trail-point" cx="${from[0]}" cy="${from[1]}" r=".075"/></g>`;
    })
    .join('');
  const cars = game.cars
    .map(
      ({ position: [x, y] }, index) =>
        `<circle class="race-car" cx="${x}" cy="${y}" r=".27" fill="${game.players[index].color}"/>`,
    )
    .join('');
  const { position, velocity } = game.cars[game.turn];
  const options = game.replaying ? [] : legalMoves(game);
  if (game.turn === 1) options.reverse();
  const steady = addVelocity(position, velocity);
  const canRepeat = options.some((point) => samePoint(point, steady));
  let hasWarning = false;
  const targets = options
    .map(([x, y]) => {
      const left = (100 * (x + inset)) / boundsWidth;
      const top = (100 * (y + inset)) / boundsHeight;
      const sameSpeed = samePoint([x, y], steady);
      const warning = wouldCrashNextTurn(game, [x, y]);
      hasWarning ||= warning;
      const destination = t('soccer.destination', {
        row: formatNumber((game.turn ? height - y : y) + 1),
        column: formatNumber((game.turn ? width - x : x) + 1),
      });
      const label = sameSpeed ? t('race.steady', { destination }) : destination;
      const warningLabel = warning ? ` ${t('race.warning')}` : '';
      return `<button type="button" class="race-target${sameSpeed ? ' race-target-steady' : ''}" style="left:${left}%;top:${top}%" data-race-target="${x},${y}"${warning ? ' data-race-risk' : ''} aria-label="${escapeHtml(label + warningLabel)}"></button>`;
    })
    .join('');
  return `<div class="race-board" data-race-board style="--race-width:${boundsWidth};--race-height:${boundsHeight};--race-color:${game.players[game.turn].color}" role="group" aria-label="${t(game.done ? 'game.finalBoard' : 'race.board')}">
    <svg viewBox="${-inset} ${-inset} ${boundsWidth} ${boundsHeight}" aria-hidden="true" focusable="false">
      <defs><clipPath id="race-surface"><path d="${surface}" clip-rule="evenodd"/></clipPath></defs>
      <path class="race-surface" d="${surface}" fill-rule="evenodd"/>
      <path class="race-island" d="${polygonPath(track.inner)}"/>
      <path class="race-grid" d="${grid}" clip-path="url(#race-surface)"/>
      <path class="race-wall" d="${surface}"/>
      <path class="race-finish" d="M${finishStart}L${finishEnd}"/>
      <text class="race-finish-label" x="${labelX}" y="${labelY}" text-anchor="${labelAnchor}">${t('race.finish')}</text>
      <g transform="translate(${finishMiddle}) rotate(${direction})"><path class="race-arrow" d="M-3 0h1.5l-.37-.32m.37.32-.37.32"/></g>
      ${paths}
      <line class="race-preview" data-race-preview x1="${position[0]}" y1="${position[1]}" x2="${position[0]}" y2="${position[1]}" visibility="hidden"/>
      ${crashMarkers.join('')}${cars}
    </svg>${renderBoardMessage(game, track, notice, canRepeat, hasWarning)}${targets}</div>`;
}

function renderPanel(game, index, openColorSelectors, gameOver) {
  const status = gameOver
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${t(game.replaying ? 'replay.reviewing' : game.done ? 'game.finalBoard' : index === game.turn ? 'game.yourTurn' : 'game.waiting')}</small>`;
  const speed = Math.max(...game.cars[index].velocity.map(Math.abs));
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'race-toggle-color',
    colorDataAttribute: 'data-race-color',
    selectorId: `race-color-selector-${index}`,
    turnFrame: true,
    statusHtml: status,
    trailingHtml: `<small class="race-speed">${t('race.speed', { speed: formatNumber(speed) })}</small>`,
  });
}

function headToHeadScores(players, history, viewer) {
  const ids = players.map((player) => player.id);
  const meetings = history.filter(
    (entry) =>
      Array.isArray(entry?.players) &&
      ids.every((id) => entry.players.some((opponent) => opponent?.id === id)),
  );
  return [viewer, 1 - viewer]
    .map((index) => ({
      label: escapeHtml(displayPlayerName(players[index])),
      value: formatNumber(meetings.filter(({ winnerId }) => winnerId === ids[index]).length),
    }))
    .concat({
      label: t('race.score.draws'),
      value: formatNumber(meetings.filter(({ winnerId }) => winnerId === null).length),
    });
}

export function renderRacetrack(
  game,
  settings,
  openColorSelectors = new Set(),
  { gameOver = false, replay = null, notice = null, history = [] } = {},
) {
  const result = gameOver
    ? renderResultDialog(
        [1, 0].map((index) => ({
          index,
          scores: headToHeadScores(game.players, history, index),
          resultKey: game.winner === null ? 'draw' : game.winner === index ? 'win' : 'loss',
          message: t(
            game.cars.every((car) => car.finish !== null)
              ? 'race.result.distance'
              : 'race.result.lap',
          ),
        })),
        {
          canReplay: game.moves.length > 0,
          rematchAction: 'racetrack-rematch',
          extraExitAction: { action: 'racetrack-new-track', labelKey: 'race.newTrack' },
          menuAction: 'racetrack-menu',
        },
      )
    : '';
  const tools = replay
    ? renderReplayControls(replay, { placement: 'center' })
    : game.done
      ? '<div class="race-tools-space" aria-hidden="true"></div>'
      : renderGameOptionsControl(settings, { gameId: gameIds.racetrack, faceTop: game.turn === 1 });
  return `<div class="game race-game${replay ? ' race-replay' : ''}">${renderPanel(game, 1, openColorSelectors, gameOver)}<div class="boardwrap"${turnCueAttributes(game, gameIds.racetrack)}>${renderBoard(game, notice)}</div>${renderPanel(game, 0, openColorSelectors, gameOver)}${tools}${result}</div>`;
}

const ruleGrid =
  '<path class="race-rule-grid" d="M1 0v5m1-5v5m1-5v5m1-5v5M0 1h5m-5 1h5m-5 1h5m-5 1h5"/>';
const ruleTarget = (x, y, radius = '.22') => `<circle cx="${x}" cy="${y}" r="${radius}"/>`;
const ruleDiagrams = {
  repeat: `${ruleGrid}<path d="M.85 4.15 2.5 2.5"/><path class="race-rule-ghost" d="M2.5 2.5 4.15 .85"/><circle class="race-rule-ink" cx="2.5" cy="2.5" r=".24"/>${ruleTarget(4.15, 0.85)}${ruleTarget(4.15, 0.85, '.46')}`,
  adjust: `${ruleGrid}${[1, 2.5, 4].flatMap((y) => [1, 2.5, 4].map((x) => ruleTarget(x, y))).join('')}${ruleTarget(2.5, 2.5, '.46')}`,
  crash:
    '<path d="M.45 1.35h4.1M.45 4.25h4.1"/><path class="race-rule-ghost" d="M1.7 3.35 3.75 .45"/><circle class="race-rule-ink" cx="1.7" cy="3.35" r=".29"/>',
  finish:
    '<path d="M.8 4.55V.45m3.4 0v4.1"/><path class="race-rule-ghost" d="M.8 2.5h3.4"/><path d="M2.5 4.2V.7l-.44.55M2.5.7l.44.55"/>',
};

export function renderRacetrackRules() {
  return renderIllustratedRules({
    objective: t('race.rules.objective'),
    menuAction: 'racetrack-menu',
    steps: Object.entries(ruleDiagrams).map(([key, diagram]) => ({
      title: t(`race.rules.${key}.title`),
      body: t(`race.rules.${key}.body`),
      illustration: `<svg class="race-rule-diagram" viewBox="-.08 -.08 5.16 5.16" aria-hidden="true" focusable="false">${diagram}</svg>`,
    })),
  });
}

export function renderRacetrackPlayers(store) {
  return renderRankedPlayers(
    gameIds.racetrack,
    rankMatchPlayers(store.players, store.games.racetrack.history, getLocale()),
  );
}

export function renderRacetrackPlayerDetails(store, id) {
  const player = store.players.find((entry) => entry.id === id);
  if (!player) return null;
  const { rows, wins } = matchPlayerStats(store.games.racetrack.history, id);
  const draws = rows.filter((match) => match.winnerId === null).length;
  const history = rows
    .slice()
    .reverse()
    .map((match) => {
      const rival = match.players.find((entry) => entry.id !== id);
      const outcome = match.winnerId === null ? 'draw' : match.winnerId === id ? 'win' : 'loss';
      return `<article>${escapeHtml(displayPlayerName(rival))} · ${t(`players.result.${outcome}`)}<br><small>${formatDate(match.date)}</small></article>`;
    })
    .join('');
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', wins)} · ${plural('players.losses', rows.length - wins - draws)} · ${plural('players.draws', draws)}</p><div class="history">${history}</div><button data-action="racetrack-players">${t('common.back')}</button>`;
}
