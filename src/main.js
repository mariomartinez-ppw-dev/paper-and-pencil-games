import '../style.css';
import '@fontsource/caveat/latin-600.css';

import {
  Game,
  captureMessage,
  hydrateGame,
  renderGame,
  renderGameOptions,
  renderGameOver,
  renderRestartConfirmation,
} from './games/dots-and-boxes/index.js';
import { gameIds } from './games/registry.js';
import { resolveLocale, setLocale, t } from './i18n.js';
import { navigate, playerPath, routeFromHash } from './router.js';
import { renderCatalog } from './screens/catalog.js';
import { renderMenu } from './screens/menu.js';
import { renderPlayerDetails, renderPlayers } from './screens/players.js';
import { renderBoardSetup, renderPlayerSetup } from './screens/setup.js';
import { renderCredits, renderRules, renderSettings } from './screens/static.js';
import { renderWelcome } from './screens/welcome.js';
import { createAudioService } from './services/audio.js';
import {
  matchingPlayer,
  resolveDraftPlayer,
  resolveSecondPlayerColor,
} from './state/player-colors.js';
import { loadStore, saveStore } from './state/app-store.js';

const app = document.querySelector('#app');
const store = loadStore();
const dotsStore = store.games.dotsAndBoxes;
const audio = createAudioService(store.settings);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const lastMoveDelay = 5000;
const lastMoveInterval = 5000;
let draft = (dotsStore.draft ?? dotsStore.last).map((player) => ({ ...player }));
let game = hydrateGame(dotsStore.active);
let finishTimer;
let lastMoveTimer;
let lastMoveFrameTimers = [];
let resultActionPending = false;
let resultFocusSide = 0;
let resultReturnFocus = null;
const restartApprovals = new Set();
const openColorSelectors = new Set();

function save() {
  saveStore(store);
}

function applyLanguage() {
  const locale = resolveLocale(
    store.settings.language,
    navigator.languages ?? [navigator.language],
  );
  setLocale(locale);
  document.documentElement.lang = locale;
}

function applyTheme() {
  document.documentElement.dataset.theme =
    store.settings.theme === 'system'
      ? matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : store.settings.theme;
}

function show(html) {
  clearLastMoveCue();
  app.innerHTML = html;
  audio.ambience();
  scheduleLastMoveCue();
}

function clearLastMoveCue() {
  clearTimeout(lastMoveTimer);
  lastMoveTimer = undefined;
  lastMoveFrameTimers.forEach(clearTimeout);
  lastMoveFrameTimers = [];
  const line = document.querySelector('[data-last-move]');
  const originalPath = line?.dataset.wobblePaths?.split(';')[0];
  if (originalPath) line.setAttribute('d', originalPath);
  document.querySelector('[data-last-move-outline]')?.classList.remove('visible');
}

function canShowLastMoveCue() {
  const options = document.querySelector('#game-options');
  return (
    routeFromHash(location.hash).name === 'game' &&
    game &&
    !game.done &&
    Object.keys(game.edges).length >= 6 &&
    !openColorSelectors.size &&
    !options?.open &&
    document.visibilityState === 'visible' &&
    Boolean(document.querySelector('[data-last-move]'))
  );
}

function showLastMoveCue() {
  if (!canShowLastMoveCue()) {
    clearLastMoveCue();
    return;
  }

  if (reducedMotion.matches) {
    document.querySelector('[data-last-move-outline]')?.classList.add('visible');
    return;
  }

  const line = document.querySelector('[data-last-move]');
  const paths = line?.dataset.wobblePaths?.split(';') ?? [];
  lastMoveFrameTimers = paths.map((path, index) =>
    setTimeout(() => {
      if (line?.isConnected && canShowLastMoveCue()) line.setAttribute('d', path);
    }, index * 100),
  );
  lastMoveTimer = setTimeout(showLastMoveCue, lastMoveInterval);
}

function scheduleLastMoveCue() {
  clearTimeout(lastMoveTimer);
  lastMoveTimer = undefined;
  if (!canShowLastMoveCue()) return;
  lastMoveTimer = setTimeout(showLastMoveCue, lastMoveDelay);
}

function showGameOver(game) {
  openColorSelectors.clear();
  resultActionPending = false;
  resultFocusSide = 0;
  resultReturnFocus = null;
  show(renderGameOver(game));
  const dialog = document.querySelector('#game-result');
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    dialog.close();
    document.querySelector(`[data-action="show-result"][data-i="${resultFocusSide}"]`)?.focus();
  });
  dialog.showModal();
  dialog.focus();
}

function redirect(path) {
  navigate(path, { replace: true });
}

function renderRoute() {
  const route = routeFromHash(location.hash);
  if (route.name === 'redirect') {
    redirect(route.to);
    return;
  }
  switch (route.name) {
    case 'welcome':
      show(renderWelcome(store.settings));
      break;
    case 'catalog':
      show(renderCatalog(Boolean(dotsStore.active)));
      break;
    case 'menu':
      show(renderMenu(Boolean(dotsStore.active)));
      break;
    case 'setup-player-1':
      show(renderPlayerSetup(draft, 0));
      break;
    case 'setup-player-2':
      show(renderPlayerSetup(draft, 1));
      break;
    case 'setup-board':
      show(renderBoardSetup());
      break;
    case 'game': {
      game = game?.done ? null : (game ?? hydrateGame(dotsStore.active));
      if (!game) {
        redirect(dotsStore.completed ? '/games/dots-and-boxes/game-over' : '/games/dots-and-boxes');
      } else show(renderGame(game, store.settings, '', 0, openColorSelectors));
      break;
    }
    case 'game-over':
      game = game?.done ? game : hydrateGame(dotsStore.completed);
      if (!game) redirect('/games/dots-and-boxes');
      else showGameOver(game);
      break;
    case 'players':
      show(renderPlayers(store));
      break;
    case 'player-details': {
      const html = renderPlayerDetails(store, route.playerId);
      if (!html) redirect('/games/dots-and-boxes/players');
      else show(html);
      break;
    }
    case 'settings':
      show(renderSettings(store.settings));
      break;
    case 'rules':
      show(renderRules());
      break;
    case 'credits':
      show(renderCredits());
      break;
    default:
      redirect('/games');
  }
}

function saveDraft() {
  dotsStore.draft = draft.map((player) => ({ ...player }));
  save();
}

function updateSetupColorSelection() {
  document.querySelectorAll('[data-color]').forEach((swatch) => {
    const selected =
      swatch.dataset.color ===
      draft[routeFromHash(location.hash).name === 'setup-player-2' ? 1 : 0].color;
    swatch.setAttribute('aria-pressed', selected);
    swatch.textContent = selected ? '✓' : '';
  });
}

function registerPlayer(player, index) {
  const name = player.name.trim();
  const autoPlayer = name ? null : index + 1;
  let registered = matchingPlayer(store.players, draft, index);
  if (!registered) {
    registered = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      name,
      color: player.color,
      ...(autoPlayer ? { autoPlayer } : {}),
    };
    store.players.push(registered);
  } else if (!registered.color) {
    registered.color = player.color;
  }
  return {
    id: registered.id,
    name: registered.name,
    color: player.color,
    ...(registered.autoPlayer ? { autoPlayer: registered.autoPlayer } : {}),
  };
}

function persistGame() {
  dotsStore.active = game;
  save();
}

function changePlayerColor(index, color) {
  if (!game || game.done || game.players[1 - index].color.toLowerCase() === color.toLowerCase())
    return;

  game.players[index].color = color;
  const registered = store.players.find((player) => player.id === game.players[index].id);
  if (registered) registered.color = color;
  const savedPlayer =
    dotsStore.last.find((player) => player.id === game.players[index].id) ?? dotsStore.last[index];
  if (savedPlayer) savedPlayer.color = color;
  const draftPlayer = draft.find((player) => player.id === game.players[index].id) ?? draft[index];
  if (draftPlayer) {
    draftPlayer.color = color;
  }
  openColorSelectors.delete(index);
  persistGame();
  show(renderGame(game, store.settings, '', 0, openColorSelectors));
}

function resetGameOptions(dialog) {
  restartApprovals.clear();
  dialog.innerHTML = renderGameOptions(store.settings, Object.keys(game.edges).length > 0);
}

function showRestartConfirmation(dialog) {
  dialog.innerHTML = renderRestartConfirmation(game, restartApprovals);
  const nextPlayer = [0, 1].find((index) => !restartApprovals.has(index));
  const target = restartApprovals.size
    ? dialog.querySelector(`[data-action="confirm-restart"][data-i="${nextPlayer}"]`)
    : dialog.querySelector('[data-action="cancel-restart"]');
  target?.focus();
}

function startGame(size) {
  draft[0] = registerPlayer(draft[0], 0);
  draft[1] = registerPlayer(draft[1], 1);
  dotsStore.last = draft.map((player) => ({ ...player }));
  delete dotsStore.draft;
  delete dotsStore.completed;
  game = new Game(
    size,
    draft.map((player) => ({ ...player })),
  );
  persistGame();
  navigate('/games/dots-and-boxes/play');
}

function move(edge) {
  if (routeFromHash(location.hash).name !== 'game' || !game) return;
  const [direction, row, column] = edge.split('-');
  const result = game.play(direction, +row, +column);
  if (!result) return;

  audio.playMove(result.count);
  persistGame();
  const capturedInStreak = result.ended || game.streak;
  const message = result.count ? captureMessage(capturedInStreak) : '';
  show(renderGame(game, store.settings, message, result.p, openColorSelectors));

  if (game.done) {
    dotsStore.history.push({
      players: game.players,
      scores: game.scores,
      n: game.n,
      date: new Date().toISOString(),
    });
    dotsStore.completed = game;
    dotsStore.active = null;
    save();
    clearTimeout(finishTimer);
    finishTimer = setTimeout(
      () => navigate('/games/dots-and-boxes/game-over'),
      message ? 1250 : 450,
    );
  }
}

function exportData() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'paper-pencil-games-data.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

app.addEventListener('input', (event) => {
  if (event.target.id !== 'name') return;
  const route = routeFromHash(location.hash);
  const index = route.name === 'setup-player-2' ? 1 : 0;
  draft[index].name = event.target.value;
  if (event.target.value) delete draft[index].autoPlayer;
  else draft[index].autoPlayer = index + 1;
  saveDraft();
});

app.addEventListener('change', (event) => {
  if (event.target.id === 'name') {
    const index = routeFromHash(location.hash).name === 'setup-player-2' ? 1 : 0;
    draft[index].name = event.target.value.trim();
    resolveDraftPlayer(store.players, draft, index);
    saveDraft();
    updateSetupColorSelection();
    return;
  }
  const key = event.target.dataset.setting;
  if (!key) return;
  store.settings[key] =
    event.target.type === 'checkbox' ? event.target.checked : event.target.value;
  save();
  if (key === 'language') {
    applyLanguage();
    renderRoute();
    return;
  }
  applyTheme();
  audio.ambience();
});

app.addEventListener('keydown', (event) => {
  if (event.target.dataset.edge && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    move(event.target.dataset.edge);
  }
});

app.addEventListener('click', (event) => {
  if (event.target.matches('dialog.game-options')) {
    const dialog = event.target;
    dialog.close();
    resetGameOptions(dialog);
    scheduleLastMoveCue();
    return;
  }

  const element = event.target.closest(
    '[data-action],[data-color],[data-game-color],[data-size],[data-edge],[data-player]',
  );
  if (!element) return;
  const data = element.dataset;

  if (element.hasAttribute('data-result-action')) {
    if (resultActionPending) return;
    resultActionPending = true;
    resultFocusSide = +data.i;
    document.querySelectorAll('[data-result-action]').forEach((button) => (button.disabled = true));
  }

  if (data.edge) return move(data.edge);
  if (data.player) return navigate(playerPath(data.player));
  if (data.gameColor) return changePlayerColor(+data.i, data.gameColor);
  if (data.color) {
    const route = routeFromHash(location.hash);
    const index = route.name === 'setup-player-2' ? 1 : 0;
    draft[index].color = data.color;
    const registered = matchingPlayer(store.players, draft, index);
    if (registered) registered.color = data.color;
    saveDraft();
    renderRoute();
    return;
  }
  if (data.size) return startGame(+data.size);

  switch (data.action) {
    case 'splash-start':
      audio.unlock();
      element.disabled = true;
      setTimeout(() => navigate('/games'), 1400);
      break;
    case 'splash-audio':
      store.settings.ambient = !store.settings.ambient;
      save();
      if (store.settings.ambient) audio.unlock();
      else audio.ambience();
      renderRoute();
      break;
    case 'new':
      if (dotsStore.active && !confirm(t('game.replaceUnfinished'))) return;
      draft = dotsStore.last.map((player) => ({ ...player }));
      saveDraft();
      navigate('/games/dots-and-boxes/setup/player-1');
      break;
    case 'continue': {
      const index = +data.i;
      draft[index].name = document.querySelector('#name').value.trim();
      resolveDraftPlayer(store.players, draft, index);
      if (!index) resolveSecondPlayerColor(store.players, draft);
      saveDraft();
      navigate(
        index ? '/games/dots-and-boxes/setup/board' : '/games/dots-and-boxes/setup/player-2',
      );
      break;
    }
    case 'backsetup':
      navigate('/games/dots-and-boxes/setup/player-1');
      break;
    case 'backsize':
      navigate('/games/dots-and-boxes/setup/player-2');
      break;
    case 'open-game-options':
      clearLastMoveCue();
      resetGameOptions(document.querySelector('#game-options'));
      document
        .querySelector('#game-options')
        .addEventListener('close', scheduleLastMoveCue, { once: true });
      document.querySelector('#game-options').showModal();
      break;
    case 'toggle-color': {
      const index = +data.i;
      if (openColorSelectors.has(index)) openColorSelectors.delete(index);
      else openColorSelectors.add(index);
      show(renderGame(game, store.settings, '', 0, openColorSelectors));
      document.querySelector(`[data-action="toggle-color"][data-i="${index}"]`)?.focus();
      break;
    }
    case 'close-game-options': {
      const dialog = document.querySelector('#game-options');
      dialog.close();
      resetGameOptions(dialog);
      scheduleLastMoveCue();
      break;
    }
    case 'request-restart':
      if (!Object.keys(game.edges).length) break;
      restartApprovals.clear();
      showRestartConfirmation(document.querySelector('#game-options'));
      break;
    case 'cancel-restart':
      resetGameOptions(document.querySelector('#game-options'));
      document.querySelector('[data-action="close-game-options"]')?.focus();
      break;
    case 'confirm-restart':
      restartApprovals.add(+data.i);
      if (restartApprovals.size < 2) {
        showRestartConfirmation(document.querySelector('#game-options'));
        break;
      }
      game.restart();
      restartApprovals.clear();
      persistGame();
      show(renderGame(game, store.settings, '', 0, openColorSelectors));
      break;
    case 'view-final-board':
      document.querySelector('#game-result').close();
      (resultReturnFocus?.isConnected
        ? resultReturnFocus
        : document.querySelector(`[data-action="show-result"][data-i="${resultFocusSide}"]`)
      )?.focus();
      break;
    case 'show-result': {
      const dialog = document.querySelector('#game-result');
      resultActionPending = false;
      resultFocusSide = +data.i;
      resultReturnFocus = element;
      dialog.querySelectorAll('[data-result-action]').forEach((button) => {
        button.disabled = false;
      });
      dialog.showModal();
      dialog
        .querySelector(`[data-action="view-final-board"][data-i="${resultFocusSide}"]`)
        ?.focus();
      break;
    }
    case 'menu':
    case 'pause':
      navigate('/games/dots-and-boxes');
      break;
    case 'catalog':
      navigate('/games');
      break;
    case 'open-game':
      if (data.game === gameIds.dotsAndBoxes) navigate('/games/dots-and-boxes');
      break;
    case 'resume':
      game = hydrateGame(dotsStore.active);
      navigate('/games/dots-and-boxes/play');
      break;
    case 'rematch': {
      const previous = game ?? hydrateGame(dotsStore.completed);
      game = new Game(previous.n, previous.players);
      game.turn = game.first = 1 - previous.first;
      delete dotsStore.completed;
      persistGame();
      navigate('/games/dots-and-boxes/play');
      break;
    }
    case 'players':
      navigate('/games/dots-and-boxes/players');
      break;
    case 'settings':
      navigate('/settings');
      break;
    case 'rules':
      navigate('/games/dots-and-boxes/how-to-play');
      break;
    case 'credits':
      navigate('/credits');
      break;
    case 'mute':
      store.settings.sound = !store.settings.sound;
      save();
      element.textContent = t('game.pencilSound', {
        state: t(store.settings.sound ? 'common.on' : 'common.off'),
      });
      element.setAttribute('aria-pressed', store.settings.sound);
      break;
    case 'amb':
      store.settings.ambient = !store.settings.ambient;
      save();
      audio.ambience();
      element.textContent = t('game.classroom', {
        state: t(store.settings.ambient ? 'common.on' : 'common.off'),
      });
      element.setAttribute('aria-pressed', store.settings.ambient);
      break;
    case 'export':
      exportData();
      break;
  }
});

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
reducedMotion.addEventListener('change', () => {
  clearLastMoveCue();
  scheduleLastMoveCue();
});
document.addEventListener('visibilitychange', () => {
  clearLastMoveCue();
  if (document.visibilityState === 'visible') scheduleLastMoveCue();
});
window.addEventListener('languagechange', () => {
  if (store.settings.language !== 'auto') return;
  applyLanguage();
  renderRoute();
});
window.addEventListener('hashchange', renderRoute);
applyLanguage();
applyTheme();
if (!location.hash) redirect('/welcome');
else renderRoute();

if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(console.warn);
}
