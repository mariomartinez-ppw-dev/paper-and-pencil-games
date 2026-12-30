import '../style.css';
import { validDifficulty } from './games/rabbit-race/difficulty.js';
import { generateBoard as generateRabbitBoard } from './games/rabbit-race/generator.js';
import { animateDie } from './game/dice/animation.js';
import { rollD6 } from './game/dice/random.js';
import {
  backToChoice as backRabbitChoice,
  chooseAction as chooseRabbitAction,
  confirmBush as confirmRabbitBush,
  createGame as createRabbitRace,
  endTurn as endRabbitTurn,
  move as moveRabbit,
  previewBush as previewRabbitBush,
  roll as rollRabbitDie,
} from './games/rabbit-race/Game.js';
import { bindMoves as bindRabbitMoves } from './games/rabbit-race/input.js';
import {
  rabbitDialogOptions,
  renderRabbitRules,
  renderGame as renderRabbitRace,
} from './games/rabbit-race/view.js';
import { mountRabbitMenuIcon } from './games/rabbit-race/icon.js';
import { renderRabbitPlayerDetails, renderRabbitPlayers } from './games/rabbit-race/scores.js';

import {
  Game,
  captureMessage,
  hydrateGame,
  renderGame,
  renderGameOptions,
  renderGameOver,
  renderRestartConfirmation,
} from './games/dots-and-boxes/index.js';
import {
  TicTacToeGame,
  hydrateTicTacToeGame,
  renderTicTacToeGame,
  renderTicTacToeMenu,
  renderTicTacToePlayerDetails,
  renderTicTacToePlayers,
  renderTicTacToeRules,
} from './games/tic-tac-toe/index.js';
import {
  HexGame,
  hydrateHexGame,
  renderHexGame,
  renderHexMenu,
  renderHexPlayerDetails,
  renderHexPlayers,
  renderHexRules,
} from './games/hex/index.js';
import {
  SproutsGame,
  hydrateSproutsGame,
  pathData as sproutsPathData,
  renderSproutsGame,
  renderSproutsMenu,
  renderSproutsPlayerDetails,
  renderSproutsPlayers,
  renderSproutsRules,
} from './games/sprouts/index.js';
import { nearestAvailableSpot, snapDistanceForCanvas } from './games/sprouts/input.js';
import { bindBattleshipBattle } from './games/battleship/battle-input.js';
import {
  renderBattleshipBattle,
  renderBattleshipGameOver,
} from './games/battleship/battle-view.js';
import { battleshipSizes } from './games/battleship/fleet.js';
import {
  battleshipDialogOptions,
  renderBattleshipFleetPreview,
  renderBattleshipMenu,
  renderBattleshipPlayerDetails,
  renderBattleshipPlayers,
  renderBattleshipRules,
} from './games/battleship/menu-view.js';
import { createBattleshipSession } from './games/battleship/session.js';
import { publicView as battleshipPublicView } from './games/battleship/views.js';
import { renderBattleshipPlacement } from './games/battleship/placement-view.js';
import { bindBattleshipPlacement } from './games/battleship/placement-input.js';
import HangmanGame, { hangmanErrorLimit, hydrateHangmanGame } from './games/hangman/Game.js';
import {
  renderHangmanGame,
  renderHangmanMenu,
  renderHangmanPlayerDetails,
  renderHangmanPlayers,
  renderHangmanRules,
  renderHangmanWordEntry,
} from './games/hangman/view.js';
import {
  createGame as createPaperSoccerGame,
  playMove as playPaperSoccerMove,
} from './games/paper-soccer/Game.js';
import { bindPaperSoccerMoves } from './games/paper-soccer/input.js';
import {
  renderPaperSoccerGame,
  renderPaperSoccerMenu,
  renderPaperSoccerPlayerDetails,
  renderPaperSoccerPlayers,
  renderPaperSoccerRules,
} from './games/paper-soccer/view.js';
import {
  createGame as createRacetrackGame,
  crash as crashRacetrack,
  legalMoves as racetrackMoves,
  playMove as playRacetrackMove,
} from './games/racetrack/Game.js';
import { requestTrack } from './games/racetrack/generation/request.js';
import { bindRacetrackMoves } from './games/racetrack/input.js';
import { trackForStarter } from './games/racetrack/track.js';
import {
  renderRacetrack,
  renderRacetrackPlayerDetails,
  renderRacetrackPlayers,
  renderRacetrackRules,
} from './games/racetrack/view.js';
import {
  columns as fourColumns,
  createGame as createFourInARow,
  landingRow as fourLandingRow,
  playMove as playFourInARow,
  rows as fourRows,
} from './games/four-in-a-row/Game.js';
import { bindFourInARowInput } from './games/four-in-a-row/input.js';
import { mountFourInARowMenuIcon } from './games/four-in-a-row/menu-icon.js';
import { fallKeyframes } from './games/four-in-a-row/motion.js';
import {
  renderFourInARowPlayerDetails,
  renderFourInARowPlayers,
} from './games/four-in-a-row/scores.js';
import {
  landingY,
  launchY,
  positionDropPreview,
  renderFourInARow,
  renderFourInARowRules,
} from './games/four-in-a-row/view.js';
import { gameActionPrefix, gameById, gameIds, games } from './games/registry.js';
import {
  activeGamesFor,
  battleshipProgress,
  mostRecentActiveGame,
  recordPlayedGame,
} from './state/game-navigation.js';
import {
  completeGameStore,
  ensureRegisteredGamePlayers,
  syncPlayerColor,
} from './game/controller.js';
import {
  battleshipReplaySource,
  hasReplay,
  rabbitReplaySource,
  replayFrame,
  replaySpeeds,
} from './game/replay.js';
import { renderGameOptionsDialog, renderOptionStateLabel } from './game/view.js';
import { animateStroke, animateStrokeSequence } from './game/stroke.js';
import { resolveLocale, setLocale, t } from './i18n.js';
import {
  battleshipPlayerPath,
  hexPlayerPath,
  hangmanPlayerPath,
  navigate,
  paperSoccerPlayerPath,
  playerPath,
  routeFromHash,
  sproutsPlayerPath,
  ticTacToePlayerPath,
} from './router.js';
import { mountBattleshipMenuIcon } from './games/battleship/menu-icon.js';
import { mountDotsMenuIcon } from './games/dots-and-boxes/menu-icon.js';
import { mountHangmanMenuIcon } from './games/hangman/menu-icon.js';
import { mountHexMenuIcon } from './games/hex/menu-icon.js';
import { mountPaperSoccerMenuIcon } from './games/paper-soccer/menu-icon.js';
import { mountRacetrackMenuIcon } from './games/racetrack/menu-icon.js';
import { mountSproutsMenuIcon } from './games/sprouts/menu-icon.js';
import { mountTicTacToeMenuIcon } from './games/tic-tac-toe/menu-icon.js';
import { renderCatalog } from './screens/catalog.js';
import { renderGameMenu, renderMenu } from './screens/menu.js';
import { renderPlayerDetails, renderPlayers } from './screens/players.js';
import { renderBoardSetup, renderPlayerSetup, renderSproutsSpotSetup } from './screens/setup.js';
import {
  ambientDescriptionIds,
  renderCredits,
  renderRules,
  renderSettings,
} from './screens/static.js';
import { renderWelcome, welcomeSoundStatus } from './screens/welcome.js';
import { createAudioService } from './services/audio.js';
import {
  matchingPlayer,
  resolveDraftPlayer,
  resolveSecondPlayerColor,
} from './state/player-colors.js';
import { createPlayerDraft, registerPlayer, registerPlayers } from './state/player-setup.js';
import {
  battleshipHistoryEntry,
  defaultBattleshipPlayers,
  loadStore,
  saveStore,
  ticTacToeSessionForPlayers,
} from './state/app-store.js';
import { exportStore, parseImport, replaceStore } from './state/data-transfer.js';

const app = document.querySelector('#app');
const store = loadStore();
const dotsStore = store.games.dotsAndBoxes;
const ticTacToeStore = store.games.ticTacToe;
const hexStore = store.games.hex;
const sproutsStore = store.games.sprouts;
const hangmanStore = store.games.hangman;
const battleshipStore = store.games.battleship;
const rabbitRaceStore = store.games.rabbitRace;
const rabbitRacePath = gameById(gameIds.rabbitRace).entryPath;
let rabbitHandoverTimer;
let rabbitBushStrokes;
let rabbitDieAnimation;
const paperSoccerStore = store.games.paperSoccer;
const paperSoccerPath = gameById(gameIds.paperSoccer).entryPath;
const fourStore = store.games.fourInARow;
const fourPath = gameById(gameIds.fourInARow).entryPath;
const racetrackStore = store.games.racetrack;
const racetrackPath = gameById(gameIds.racetrack).entryPath;
const battleship = createBattleshipSession(
  battleshipStore.active,
  (game, draft, players) => {
    if (game.phase === 'finished' && battleshipStore.active?.phase !== 'finished') {
      battleshipStore.history.push(battleshipHistoryEntry(game, undefined, players));
    }
    battleshipStore.active = game;
    battleshipStore.draft = draft;
    battleshipStore.players = players;
    save();
  },
  { savedDraft: battleshipStore.draft, savedPlayers: battleshipStore.players },
);
const audio = createAudioService(store.settings);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let currentMenuIcon;
let unmountMenuIcon;
const battleshipBattle = bindBattleshipBattle(
  app,
  battleship,
  show,
  audio,
  renderBattleshipOptions,
  reducedMotion,
  () => redirect('/games/battleship/game-over'),
);
const battleshipPlacementInput = bindBattleshipPlacement(app, battleship, showBattleshipPlacement);
const dotsStrokeDuration = 160;
const dotsMoveSound = 'dotsMoveSound';
const resultRevealDelay = 1000;
const racetrackNoticeDuration = 4500;
const hangmanTiltDuration = 350;
const hexWinningStepDuration = 160;
const replayStartDelay = 600;
const replayStepDelay = 1000;
const battleshipReplayCueDuration = 320;
let draft = (dotsStore.draft ?? dotsStore.last).map((player) => ({ ...player }));
let game = hydrateGame(dotsStore.active);
let ticTacToeDraft = (ticTacToeStore.draft ?? ticTacToeStore.last).map((player) => ({
  ...player,
}));
let ticTacToeGame = hydrateTicTacToeGame(ticTacToeStore.active);
let hexDraft = (hexStore.draft ?? hexStore.last).map((player) => ({ ...player }));
let hexGame = hydrateHexGame(hexStore.active);
let sproutsDraft = (sproutsStore.draft ?? sproutsStore.last).map((player) => ({ ...player }));
let sproutsGame = hydrateSproutsGame(sproutsStore.active);
let hangmanDraft = createPlayerDraft(
  hangmanStore.draft ?? hangmanStore.last,
  gameById(gameIds.hangman).playerSetup,
);
let battleshipDraft = createPlayerDraft(
  battleshipStore.playerDraft ?? battleshipStore.last ?? defaultBattleshipPlayers,
  gameById(gameIds.battleship).playerSetup,
);
let paperSoccerDraft = (paperSoccerStore.draft ?? paperSoccerStore.last).map((player) => ({
  ...player,
}));
let racetrackDraft = (racetrackStore.draft ?? racetrackStore.last).map((player) => ({ ...player }));
let fourDraft = (fourStore.draft ?? fourStore.last).map((player) => ({ ...player }));
let rabbitRaceDraft = createPlayerDraft(
  rabbitRaceStore.draft ?? rabbitRaceStore.last,
  gameById(gameIds.rabbitRace).playerSetup,
);
const playerSetupFlows = {
  [gameIds.rabbitRace]: {
    getDraft: () => rabbitRaceDraft,
    gameStore: rabbitRaceStore,
    finish: startRabbitRace,
  },
  [gameIds.fourInARow]: {
    getDraft: () => fourDraft,
    gameStore: fourStore,
    finish: startFourInARow,
  },
  [gameIds.racetrack]: {
    getDraft: () => racetrackDraft,
    gameStore: racetrackStore,
    finish: startRacetrackGame,
  },
  [gameIds.paperSoccer]: {
    getDraft: () => paperSoccerDraft,
    gameStore: paperSoccerStore,
    finish: startPaperSoccerGame,
  },
  [gameIds.dotsAndBoxes]: {
    getDraft: () => draft,
    gameStore: dotsStore,
    finish: () => navigate('/games/dots-and-boxes/setup/board'),
  },
  [gameIds.ticTacToe]: {
    getDraft: () => ticTacToeDraft,
    gameStore: ticTacToeStore,
    finish: startTicTacToeGame,
  },
  [gameIds.hex]: {
    getDraft: () => hexDraft,
    gameStore: hexStore,
    finish: () => navigate('/games/hex/setup/board'),
  },
  [gameIds.sprouts]: {
    getDraft: () => sproutsDraft,
    gameStore: sproutsStore,
    finish: () => navigate('/games/sprouts/setup/spots'),
  },
  [gameIds.hangman]: {
    getDraft: () => hangmanDraft,
    gameStore: hangmanStore,
    finish: prepareHangmanRound,
  },
  [gameIds.battleship]: {
    getDraft: () => battleshipDraft,
    gameStore: battleshipStore,
    draftKey: 'playerDraft',
    finish: startBattleshipGame,
  },
};
let hangmanGame = hydrateHangmanGame(hangmanStore.active ?? hangmanStore.completed);
let sproutsSelectedSpot = null;
let sproutsFeedbackKey = null;
let sproutsDrawing = null;
let suppressSproutsClick = false;
let finishTimer;
let dotsStroke;
let stopDotsCapture;
let ticTacToeStrokes;
let stopTicTacToeVictory;
let hangmanStrokes;
let resultActionPending = false;
let resultFocusSide = 0;
let resultReturnFocus = null;
let replayState = null;
let replayTimer;
const restartApprovals = new Set();
const openColorSelectors = new Set();
const openTicTacToeColorSelectors = new Set();
const openHexColorSelectors = new Set();
const openSproutsColorSelectors = new Set();
const openPaperSoccerColorSelectors = new Set();
let paperSoccerBounceTimer;
const openRacetrackColorSelectors = new Set();
let racetrackCrashTimer;
let racetrackNotice;
let racetrackGeneration;
let fourDrop;
let fourWinningStroke;
bindFourInARowInput(app, moveFourInARow);
bindPaperSoccerMoves(app, movePaperSoccer);
bindRacetrackMoves(app, moveRacetrack);

function save() {
  saveStore(store);
}

function clearFinishTimer() {
  clearTimeout(finishTimer);
  finishTimer = undefined;
}

function clearReplay() {
  clearTimeout(replayTimer);
  replayTimer = undefined;
  replayState = null;
}

function replayViewState() {
  return {
    moveIndex: replayState.moveIndex,
    totalMoves: replayState.source.moves.length,
    playing: replayState.playing,
    speed: replayState.speed,
    viewerSide: replayState.viewerSide,
  };
}

function renderReplay(focusAction = null, animate = false) {
  if (!replayState) return;
  const activeAction = document.activeElement?.closest('.replay-controls [data-action]')?.dataset
    .action;
  const frame = replayFrame(replayState.kind, replayState.source, replayState.moveIndex);
  if (!frame) {
    returnToReplayResults();
    return;
  }
  const viewState = replayViewState();
  if (replayState.kind === 'dots') {
    show(renderGame(frame, store.settings, '', 0, new Set(), viewState));
  } else if (replayState.kind === 'tic-tac-toe') {
    show(renderTicTacToeGame(frame, ticTacToeStore.session, false, new Set(), viewState));
  } else if (replayState.kind === 'four-in-a-row') {
    const lastMove = animate ? frame.moves.at(-1) : null;
    const replayDrop =
      lastMove && !reducedMotion.matches
        ? {
            column: lastMove.column,
            row: Math.floor(
              frame.board.findIndex(
                (player, cell) => player !== null && cell % fourColumns === lastMove.column,
              ) / fourColumns,
            ),
          }
        : null;
    show(
      renderFourInARow(frame, store.settings, {
        replay: viewState,
        replayDrop,
      }),
    );
    if (replayDrop) {
      const board = app.querySelector('.four-board');
      animateFourDrop(board, replayDrop.column, replayDrop.row, viewState.speed, () => {
        board.querySelector('[data-four-release]').setAttribute('visibility', 'hidden');
        board.querySelectorAll('[data-four-pending]').forEach((element) => {
          element.removeAttribute('data-four-pending');
          element.removeAttribute('visibility');
        });
        playFourWinningLine();
      });
    }
  } else if (replayState.kind === 'hex') {
    show(renderHexGame(frame, store.settings, false, new Set(), viewState));
  } else if (replayState.kind === 'racetrack') {
    show(renderRacetrack(frame, store.settings, new Set(), { replay: viewState }));
  } else if (replayState.kind === 'rabbit-race') {
    show(renderRabbitRace(frame, store.settings, { replay: viewState }));
  } else if (replayState.kind === 'paper-soccer') {
    show(renderPaperSoccerGame(frame, store.settings, new Set(), { replay: viewState, animate }));
  } else if (replayState.kind === 'battleship') {
    const targetShot = replayState.previewing
      ? replayState.source.moves[replayState.moveIndex]
      : null;
    const view = { ...battleshipPublicView(frame), players: battleshipStore.players };
    show(renderBattleshipBattle(view, null, { ...viewState, targetShot }));
  } else {
    show(renderSproutsGame(frame, store.settings, new Set(), false, null, null, viewState));
  }
  const actionToFocus = focusAction ?? activeAction;
  if (actionToFocus)
    document.querySelector(`.replay-controls [data-action="${actionToFocus}"]`)?.focus();
}

function advanceReplay() {
  replayState.previewing = false;
  replayState.moveIndex += 1;
  if (replayState.moveIndex === replayState.source.moves.length) replayState.playing = false;
  renderReplay(null, true);
  scheduleReplay();
}

function previewBattleshipShot(focusAction = null) {
  replayState.previewing = true;
  renderReplay(focusAction);
  scheduleReplay();
}

function scheduleReplay(delay = null) {
  clearTimeout(replayTimer);
  if (replayState?.previewing) {
    replayTimer = setTimeout(advanceReplay, battleshipReplayCueDuration);
    return;
  }
  if (!replayState?.playing) return;
  const nextDelay = delay ?? replayStepDelay / replayState.speed;
  const isBattleship = replayState.kind === 'battleship';
  replayTimer = setTimeout(
    isBattleship ? previewBattleshipShot : advanceReplay,
    isBattleship ? nextDelay - battleshipReplayCueDuration : nextDelay,
  );
}

async function startReplay(viewerSide) {
  const routeName = routeFromHash(location.hash).name;
  const contexts = {
    'game-over': ['dots', game],
    'tic-tac-toe-game-over': ['tic-tac-toe', ticTacToeGame],
    'four-in-a-row-game-over': ['four-in-a-row', fourStore.completed],
    'hex-game-over': ['hex', hexGame],
    'sprouts-game-over': ['sprouts', sproutsGame],
    'battleship-game-over': ['battleship', battleshipStore.active],
    'paper-soccer-game-over': ['paper-soccer', paperSoccerStore.completed],
    'rabbit-race-game-over': ['rabbit-race', rabbitRaceStore.completed],
    'racetrack-game-over': ['racetrack', racetrackStore.completed],
  };
  const [kind, savedGame] = contexts[routeName] ?? [];
  const source =
    kind === 'battleship'
      ? battleshipReplaySource(savedGame)
      : kind === 'rabbit-race'
        ? rabbitReplaySource(savedGame)
        : savedGame;
  if (replayState || !kind || !hasReplay(source)) return;
  const closed = await closeResultDialog(document.querySelector('#game-result'));
  if (!closed || routeFromHash(location.hash).name !== routeName) return;
  replayState = {
    kind,
    source,
    moveIndex: 0,
    previewing: false,
    playing: !reducedMotion.matches,
    speed: 1,
    viewerSide,
  };
  resultActionPending = false;
  renderReplay('replay-toggle');
  scheduleReplay(replayStartDelay);
}

function returnToReplayResults() {
  if (!replayState) return;
  const { kind, source, viewerSide } = replayState;
  clearReplay();
  if (kind === 'dots') showGameOver(source, viewerSide, 'replay-open');
  else if (kind === 'tic-tac-toe') {
    showTicTacToeGameOver(source, viewerSide, 'replay-open');
  } else if (kind === 'four-in-a-row') {
    showFourInARowResult(source, 'replay-open');
  } else if (kind === 'hex') showHexGameOver(source, viewerSide, 'replay-open');
  else if (kind === 'racetrack') showRacetrackGameOver(source, viewerSide, 'replay-open');
  else if (kind === 'rabbit-race') showRabbitResult(source, viewerSide, 'replay-open');
  else if (kind === 'paper-soccer') showPaperSoccerGameOver(source, viewerSide, 'replay-open');
  else if (kind === 'battleship') {
    showBattleshipGameOver(battleship.view(), viewerSide, 'replay-open');
  } else showSproutsGameOver(source, viewerSide, 'replay-open');
}

function stepReplay(moveIndex, focusAction) {
  if (!replayState) return;
  clearTimeout(replayTimer);
  replayState.previewing = false;
  replayState.playing = false;
  const nextIndex = Math.max(0, Math.min(replayState.source.moves.length, moveIndex));
  const animate = replayState.kind === 'four-in-a-row' && nextIndex > replayState.moveIndex;
  replayState.moveIndex = nextIndex;
  renderReplay(focusAction, animate);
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

function mountRacetrackCover(container, motion, entering) {
  const ink = racetrackStore.active?.players?.[0]?.color ?? racetrackStore.last[0]?.color;
  return mountRacetrackMenuIcon(container, motion, entering, ink);
}

function show(html, mountMenuIcon) {
  rabbitDieAnimation?.cancel();
  rabbitDieAnimation = undefined;
  rabbitBushStrokes?.cancel();
  rabbitBushStrokes = undefined;
  const entering = mountMenuIcon !== currentMenuIcon;
  unmountMenuIcon?.();
  currentMenuIcon = mountMenuIcon;
  clearTimeout(paperSoccerBounceTimer);
  clearTimeout(racetrackCrashTimer);
  battleshipPlacementInput.clear();
  clearBoardStrokeEffects();
  cancelFourDrop();
  const previousTurn = app.querySelector('[data-turn-cue]')?.dataset;
  app.innerHTML = html;
  const turnBoard = app.querySelector('[data-turn-cue]');
  if (
    turnBoard &&
    !reducedMotion.matches &&
    (turnBoard.dataset.turnCue !== previousTurn?.turnCue ||
      Number(turnBoard.dataset.turnMoves) < Number(previousTurn?.turnMoves))
  ) {
    requestAnimationFrame(async () => {
      if (!turnBoard.isConnected) return;
      const marks = turnBoard
        .getAnimations({ subtree: true })
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
      await Promise.allSettled([
        ticTacToeStrokes?.finished,
        ...marks.map((animation) => animation.finished),
      ]);
      if (turnBoard.isConnected && !reducedMotion.matches) {
        turnBoard.classList.add('turn-cue-pulse');
      }
    });
  }
  if (app.firstElementChild?.classList.contains('four-game')) audio.prepareFourImpacts();
  unmountMenuIcon = mountMenuIcon?.(app, reducedMotion, entering);
  audio.ambience();
  syncHangmanAudio();
}

function renderBattleshipOptions(faceTop) {
  return renderGameOptionsDialog(
    store.settings,
    battleshipDialogOptions(battleshipStore.active.options, { faceTop }),
  );
}

function showBattleshipPlacement(view = battleship.view(), concealed = false) {
  const options = view.stage === 'fleet' ? renderBattleshipOptions() : '';
  show(renderBattleshipPlacement(view, { concealed }) + options);
}

function showBattleshipGameOver(view, focusSide = view.winner, focusAction = null) {
  resultActionPending = false;
  resultFocusSide = focusSide;
  resultReturnFocus = null;
  show(renderBattleshipGameOver(view));
  const dialog = prepareResultDialog(document.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction
      ? dialog.querySelector(`[data-action="${focusAction}"][data-i="${focusSide}"]`)
      : dialog,
  );
}

function syncHangmanAudio() {
  if (
    routeFromHash(location.hash).name !== 'hangman-game' ||
    document.hidden ||
    document.querySelector('#game-options')?.open
  ) {
    audio.stopHangmanCue();
    return;
  }

  const remaining =
    hangmanGame && !hangmanGame.done ? hangmanErrorLimit(hangmanGame) - hangmanGame.errors : 0;
  audio.updateHangmanHeartbeat(remaining);
}

function cancelResultDialogAnimation(dialog) {
  const animationCycle = Number(dialog.dataset.resultAnimationCycle ?? 0) + 1;
  dialog.dataset.resultAnimationCycle = String(animationCycle);
  dialog.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
  dialog.classList.remove('result-preparing', 'result-dealing', 'result-dismissing');
  return animationCycle;
}

function openResultDialog(dialog, focusTarget = dialog) {
  const animationCycle = cancelResultDialogAnimation(dialog);
  dialog.classList.add('result-preparing');
  dialog.showModal();
  focusTarget?.focus();

  requestAnimationFrame(() => {
    if (
      !dialog.isConnected ||
      !dialog.open ||
      Number(dialog.dataset.resultAnimationCycle) !== animationCycle
    )
      return;

    requestAnimationFrame(() => {
      if (
        !dialog.isConnected ||
        !dialog.open ||
        Number(dialog.dataset.resultAnimationCycle) !== animationCycle
      )
        return;

      dialog.classList.remove('result-preparing');
      dialog.classList.add('result-dealing');
      const animations = dialog.getAnimations({ subtree: true });
      Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
        if (
          dialog.isConnected &&
          dialog.open &&
          Number(dialog.dataset.resultAnimationCycle) === animationCycle
        ) {
          dialog.classList.remove('result-dealing');
        }
      });
    });
  });
}

async function closeResultDialog(dialog) {
  if (!dialog?.open) return true;
  const animationCycle = cancelResultDialogAnimation(dialog);

  if (!reducedMotion.matches) {
    dialog.classList.add('result-dismissing');
    const animations = dialog.getAnimations({ subtree: true });
    await Promise.allSettled(animations.map((animation) => animation.finished));
  }

  if (
    !dialog.isConnected ||
    !dialog.open ||
    Number(dialog.dataset.resultAnimationCycle) !== animationCycle
  )
    return false;

  dialog.classList.remove('result-dismissing');
  dialog.close();
  return true;
}

function handleResultDialogCancel(event) {
  event.preventDefault();
  void closeResultDialog(event.currentTarget).then((closed) => {
    if (closed)
      document.querySelector(`[data-action="show-result"][data-i="${resultFocusSide}"]`)?.focus();
  });
}

function prepareResultDialog(dialog) {
  dialog.addEventListener('cancel', handleResultDialogCancel);
  return dialog;
}

function playHexWinningTrace() {
  const board = document.querySelector('.hex-board.has-winning-path');
  if (!board || reducedMotion.matches) return;
  const animationCycle = Number(board.dataset.winningTraceCycle ?? 0) + 1;
  board.dataset.winningTraceCycle = String(animationCycle);
  board.classList.add('prepare-winning-trace');
  board.classList.remove('trace-winning');
  requestAnimationFrame(() => {
    if (!board.isConnected || Number(board.dataset.winningTraceCycle) !== animationCycle) return;

    requestAnimationFrame(() => {
      if (board.isConnected && Number(board.dataset.winningTraceCycle) === animationCycle) {
        board.classList.remove('prepare-winning-trace');
        board.classList.add('trace-winning');
      }
    });
  });
}

function playFourWinningLine() {
  const line = app.querySelector('.four-board .four-winning-line');
  if (!line || reducedMotion.matches) return;
  fourWinningStroke?.cancel();
  fourWinningStroke = animateStroke(line, 450, undefined, {
    onFinish() {
      fourWinningStroke = undefined;
    },
  });
}

function clearBoardStrokeEffects() {
  fourWinningStroke?.cancel();
  fourWinningStroke = undefined;
  dotsStroke?.cancel();
  dotsStroke = undefined;
  stopDotsCapture?.();
  stopDotsCapture = undefined;
  ticTacToeStrokes?.cancel();
  ticTacToeStrokes = undefined;
  stopTicTacToeVictory?.();
  stopTicTacToeVictory = undefined;
  hangmanStrokes?.cancel();
  hangmanStrokes = undefined;
}

function playDotsStroke(boxCount, reverse) {
  const line = app.querySelector('[data-last-move]');
  audio.vibrate(boxCount ? 35 : 12);
  dotsStroke = animateStroke(
    line,
    dotsStrokeDuration,
    () => audio.playPencilStroke(dotsMoveSound),
    {
      reducedMotion: reducedMotion.matches,
      reverse,
      onFinish() {
        dotsStroke = undefined;
        if (boxCount && routeFromHash(location.hash).name === 'game') {
          stopDotsCapture = audio.playScoreTone(dotsMoveSound);
        }
      },
    },
  );
}

function playTicTacToeStrokes(cell) {
  const setting = 'ticTacToeMoveSound';
  const paths = app.querySelectorAll(`.ttt-cell[data-cell="${cell}"] .ttt-mark path`);
  const winningPath = app.querySelector('.ttt-winning-line path');
  const continuous = paths.length === 1;
  const markDuration = continuous ? 180 : 90;
  const strokes = Array.from(paths, (path) => ({
    path,
    duration: markDuration,
    sound: () => audio.playPencilStroke(setting, { duration: markDuration, continuous }),
  }));
  if (winningPath) {
    const duration = 200;
    strokes.push({
      path: winningPath,
      duration,
      sound: () => audio.playPencilStroke(setting, { duration, continuous: true }),
    });
  }

  audio.vibrate(winningPath ? 35 : 12);
  ticTacToeStrokes = animateStrokeSequence(strokes, {
    reducedMotion: reducedMotion.matches,
    onFinish() {
      ticTacToeStrokes = undefined;
      if (winningPath && routeFromHash(location.hash).name === 'tic-tac-toe-game') {
        stopTicTacToeVictory = audio.playScoreTone(setting);
      }
    },
  });
}

function scheduleHangmanResult(game, delay = resultRevealDelay) {
  clearFinishTimer();
  finishTimer = setTimeout(() => {
    if (routeFromHash(location.hash).name === 'hangman-game' && hangmanStore.completed === game) {
      redirect('/games/hangman/game-over');
    }
  }, delay);
}

function playHangmanStrokes(errors, completedGame) {
  const paths = app.querySelectorAll(`[data-hangman-stroke="${errors}"]`);
  const strokes = Array.from(paths, (path) => {
    const duration = Math.min(170, Math.max(60, Math.round(path.getTotalLength())));
    return {
      path,
      duration,
      sound: () => audio.playPencilStroke('hangmanKeySound', { duration, continuous: true }),
    };
  });
  const revealAt = performance.now() + resultRevealDelay;
  const head = app.querySelector('[data-hangman-head-upright]');
  let tilt;
  let finished = false;

  function settleHead() {
    head?.removeAttribute('data-hangman-head-upright');
    tilt?.cancel();
  }

  function finish(playLoss) {
    if (finished) return;
    finished = true;
    if (!completedGame || routeFromHash(location.hash).name !== 'hangman-game') {
      hangmanStrokes = undefined;
      return;
    }

    if (playLoss && !reducedMotion.matches && head?.hasAttribute('data-hangman-head-upright')) {
      head.removeAttribute('data-hangman-head-upright');
      tilt = head.animate(
        [{ transform: 'none' }, { transform: getComputedStyle(head).transform }],
        {
          duration: hangmanTiltDuration,
          easing: 'ease-in-out',
        },
      );
    } else settleHead();

    const lossDuration =
      playLoss && !app.querySelector('#game-options')?.open ? audio.playHangmanLoss() : 0;
    scheduleHangmanResult(
      completedGame,
      Math.max(tilt ? hangmanTiltDuration : 0, lossDuration ?? 0, revealAt - performance.now()),
    );
  }

  audio.vibrate(12);
  const sequence = animateStrokeSequence(strokes, {
    reducedMotion: reducedMotion.matches,
    onFinish: () => finish(true),
  });
  hangmanStrokes = {
    reduceMotion() {
      if (!finished) sequence.reduceMotion();
      settleHead();
    },
    cancel() {
      sequence.cancel();
      settleHead();
      finish(false);
    },
  };
}

function showGameOver(game, focusSide = 0, focusAction = null) {
  openColorSelectors.clear();
  resultActionPending = false;
  resultFocusSide = focusSide;
  resultReturnFocus = null;
  show(renderGameOver(game));
  const dialog = prepareResultDialog(document.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction
      ? dialog.querySelector(`[data-action="${focusAction}"][data-i="${focusSide}"]`)
      : dialog,
  );
}

function showTicTacToeGameOver(currentGame, focusSide = 0, focusAction = null) {
  openTicTacToeColorSelectors.clear();
  resultActionPending = false;
  resultFocusSide = focusSide;
  resultReturnFocus = null;
  show(renderTicTacToeGame(currentGame, ticTacToeStore.session, true));
  const dialog = prepareResultDialog(document.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction
      ? dialog.querySelector(`[data-action="${focusAction}"][data-i="${focusSide}"]`)
      : dialog,
  );
}

function showHangmanGameOver(currentGame, focusSide = currentGame.guesser, focusAction = null) {
  resultActionPending = false;
  resultFocusSide = focusSide;
  resultReturnFocus = null;
  show(renderHangmanGame(currentGame, true, store.settings));
  const dialog = prepareResultDialog(document.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction
      ? dialog.querySelector(`[data-action="${focusAction}"][data-i="${focusSide}"]`)
      : dialog,
  );
}

function redirect(path) {
  navigate(path, { replace: true });
}

function renderRoute() {
  clearTimeout(rabbitHandoverTimer);
  racetrackGeneration?.abort();
  const route = routeFromHash(location.hash);
  if (route.name !== 'battleship-placement') {
    battleshipBattle.leave();
    battleship.leave();
  }
  if (route.name === 'redirect') {
    redirect(route.to);
    return;
  }
  if (route.name !== 'racetrack-game') {
    openRacetrackColorSelectors.clear();
    racetrackNotice = undefined;
  }
  if (route.name !== 'paper-soccer-game') openPaperSoccerColorSelectors.clear();
  const played = games.find(({ entryPath }) => route.path === `${entryPath}/play`);
  if (played && activeGamesFor(store).has(played.id)) recordPlayedGame(played.id);

  const setup = setupContext(route);
  if (setup) {
    show(renderPlayerSetup(setup.draft, setup.index, setup.menuAction, setup.fields));
    return;
  }

  switch (route.name) {
    case 'welcome':
      show(renderWelcome(store.settings));
      break;
    case 'catalog': {
      const activeGames = activeGamesFor(store);
      show(renderCatalog(undefined, { activeGames, recentId: mostRecentActiveGame(activeGames) }));
      break;
    }
    case 'four-in-a-row-menu':
      show(
        renderGameMenu(gameIds.fourInARow, fourStore.active, store.settings),
        mountFourInARowMenuIcon,
      );
      break;
    case 'four-in-a-row-game':
      if (fourStore.active) {
        show(renderFourInARow(fourStore.active, store.settings));
      } else {
        redirect(fourStore.completed ? `${fourPath}/game-over` : fourPath);
      }
      break;
    case 'four-in-a-row-game-over':
      if (fourStore.completed) showFourInARowResult(fourStore.completed);
      else redirect(fourPath);
      break;
    case 'four-in-a-row-players':
      show(renderFourInARowPlayers(store));
      break;
    case 'four-in-a-row-player-details': {
      const html = renderFourInARowPlayerDetails(store, route.playerId);
      if (html) show(html);
      else redirect(`${fourPath}/players`);
      break;
    }
    case 'four-in-a-row-rules':
      show(renderFourInARowRules());
      break;
    case 'racetrack-menu':
      show(
        renderGameMenu(gameIds.racetrack, racetrackStore.active, store.settings),
        mountRacetrackCover,
      );
      break;
    case 'racetrack-game':
      if (racetrackStore.active) showRacetrackGame(racetrackStore.active);
      else redirect(racetrackStore.completed ? `${racetrackPath}/game-over` : racetrackPath);
      break;
    case 'racetrack-game-over':
      if (racetrackStore.completed) showRacetrackGameOver(racetrackStore.completed);
      else redirect(racetrackPath);
      break;
    case 'racetrack-rules':
      show(renderRacetrackRules());
      break;
    case 'racetrack-players':
      show(renderRacetrackPlayers(store));
      break;
    case 'racetrack-player-details': {
      const html = renderRacetrackPlayerDetails(store, route.playerId);
      if (html) show(html);
      else redirect(`${racetrackPath}/players`);
      break;
    }
    case 'rabbit-race-menu': {
      show(
        renderGameMenu(
          gameIds.rabbitRace,
          rabbitRaceStore.active,
          store.settings,
          undefined,
          rabbitDialogOptions(rabbitRaceStore.options, { fromMenu: true }),
        ),
        mountRabbitMenuIcon,
      );
      break;
    }
    case 'rabbit-race-players':
      show(renderRabbitPlayers(store));
      break;
    case 'rabbit-race-player-details': {
      const html = renderRabbitPlayerDetails(store, route.playerId);
      if (html) show(html);
      else redirect(rabbitRacePath + '/players');
      break;
    }
    case 'rabbit-race-rules':
      show(renderRabbitRules(rabbitRaceStore.options.drawBushes));
      break;
    case 'rabbit-race-game': {
      const { active, completed } = store.games.rabbitRace;
      if (active) showRabbitRace(active);
      else redirect(completed ? rabbitRacePath + '/game-over' : rabbitRacePath);
      break;
    }
    case 'rabbit-race-game-over': {
      const game = store.games.rabbitRace.completed;
      if (!game) {
        redirect(rabbitRacePath);
        break;
      }
      showRabbitResult(game);
      break;
    }
    case 'paper-soccer-menu':
      show(
        renderPaperSoccerMenu(paperSoccerStore.active, store.settings),
        mountPaperSoccerMenuIcon,
      );
      break;
    case 'paper-soccer-game':
      if (paperSoccerStore.active) showPaperSoccerGame(paperSoccerStore.active);
      else redirect(paperSoccerStore.completed ? `${paperSoccerPath}/game-over` : paperSoccerPath);
      break;
    case 'paper-soccer-game-over':
      if (paperSoccerStore.completed) showPaperSoccerGameOver(paperSoccerStore.completed);
      else redirect(paperSoccerPath);
      break;
    case 'paper-soccer-rules':
      show(renderPaperSoccerRules());
      break;
    case 'paper-soccer-players':
      show(renderPaperSoccerPlayers(store));
      break;
    case 'paper-soccer-player-details': {
      const html = renderPaperSoccerPlayerDetails(store, route.playerId);
      if (html) show(html);
      else redirect(`${paperSoccerPath}/players`);
      break;
    }
    case 'battleship-menu':
      show(
        renderBattleshipMenu(
          battleship.inProgress && battleshipProgress(battleshipStore),
          store.settings,
          battleshipStore.options,
        ),
        mountBattleshipMenuIcon,
      );
      break;
    case 'battleship-players':
      show(renderBattleshipPlayers(battleshipStore.history));
      break;
    case 'battleship-player-details': {
      const html = renderBattleshipPlayerDetails(battleshipStore.history, route.playerId);
      if (html) show(html);
      else redirect('/games/battleship/players');
      break;
    }
    case 'battleship-rules':
      show(renderBattleshipRules(battleshipStore.options));
      break;
    case 'battleship-placement': {
      const view = battleship.view();
      if (view?.phase === 'finished') redirect('/games/battleship/game-over');
      else if (view?.stage === 'battle') battleshipBattle.render(view);
      else if (view) showBattleshipPlacement(view);
      else redirect('/games/battleship');
      break;
    }
    case 'battleship-game-over': {
      const view = battleshipStore.active?.phase === 'finished' ? battleship.view() : null;
      if (view) showBattleshipGameOver(view);
      else redirect(battleship.inProgress ? '/games/battleship/play' : '/games/battleship');
      break;
    }
    case 'menu':
      show(renderMenu(dotsStore.active, undefined, store.settings), mountDotsMenuIcon);
      break;
    case 'setup-board':
      show(renderBoardSetup({ showPlayerLabel: showPlayerSetupFor(gameIds.dotsAndBoxes) }));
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
    case 'tic-tac-toe-menu':
      show(
        renderTicTacToeMenu(ticTacToeStore.active, undefined, store.settings),
        mountTicTacToeMenuIcon,
      );
      break;
    case 'tic-tac-toe-game':
      ticTacToeGame = ticTacToeGame?.done
        ? null
        : (ticTacToeGame ?? hydrateTicTacToeGame(ticTacToeStore.active));
      if (!ticTacToeGame) {
        redirect(ticTacToeStore.completed ? '/games/tic-tac-toe/game-over' : '/games/tic-tac-toe');
      } else {
        show(
          renderTicTacToeGame(
            ticTacToeGame,
            ticTacToeStore.session,
            false,
            openTicTacToeColorSelectors,
            null,
            store.settings,
          ),
        );
      }
      break;
    case 'tic-tac-toe-game-over':
      ticTacToeGame = ticTacToeGame?.done
        ? ticTacToeGame
        : hydrateTicTacToeGame(ticTacToeStore.completed);
      if (!ticTacToeGame) redirect('/games/tic-tac-toe');
      else showTicTacToeGameOver(ticTacToeGame);
      break;
    case 'tic-tac-toe-players':
      show(renderTicTacToePlayers(store));
      break;
    case 'tic-tac-toe-player-details': {
      const html = renderTicTacToePlayerDetails(store, route.playerId);
      if (!html) redirect('/games/tic-tac-toe/players');
      else show(html);
      break;
    }
    case 'tic-tac-toe-rules':
      show(renderTicTacToeRules());
      break;
    case 'hex-menu':
      show(renderHexMenu(hexStore.active, undefined, store.settings), mountHexMenuIcon);
      break;
    case 'hex-setup-board':
      show(
        renderBoardSetup({
          game: 'hex',
          showPlayerLabel: showPlayerSetupFor(gameIds.hex),
        }),
      );
      break;
    case 'hex-game':
      hexGame = hexGame?.done ? null : (hexGame ?? hydrateHexGame(hexStore.active));
      if (!hexGame) {
        redirect(hexStore.completed ? '/games/hex/game-over' : '/games/hex');
      } else show(renderHexGame(hexGame, store.settings, false, openHexColorSelectors));
      break;
    case 'hex-game-over':
      hexGame = hexGame?.done ? hexGame : hydrateHexGame(hexStore.completed);
      if (!hexGame) redirect('/games/hex');
      else showHexGameOver(hexGame);
      break;
    case 'hex-players':
      show(renderHexPlayers(store));
      break;
    case 'hex-player-details': {
      const html = renderHexPlayerDetails(store, route.playerId);
      if (!html) redirect('/games/hex/players');
      else show(html);
      break;
    }
    case 'hex-rules':
      show(renderHexRules());
      break;
    case 'sprouts-menu':
      show(renderSproutsMenu(sproutsStore.active, undefined, store.settings), mountSproutsMenuIcon);
      break;
    case 'sprouts-setup-spots':
      show(renderSproutsSpotSetup({ showPlayerLabel: showPlayerSetupFor(gameIds.sprouts) }));
      break;
    case 'sprouts-game':
      sproutsGame = sproutsGame?.done
        ? null
        : (sproutsGame ?? hydrateSproutsGame(sproutsStore.active));
      if (!sproutsGame) {
        redirect(sproutsStore.completed ? '/games/sprouts/game-over' : '/games/sprouts');
      } else {
        show(
          renderSproutsGame(
            sproutsGame,
            store.settings,
            openSproutsColorSelectors,
            false,
            sproutsSelectedSpot,
          ),
        );
      }
      break;
    case 'sprouts-game-over':
      sproutsGame = sproutsGame?.done ? sproutsGame : hydrateSproutsGame(sproutsStore.completed);
      if (!sproutsGame) redirect('/games/sprouts');
      else showSproutsGameOver(sproutsGame);
      break;
    case 'sprouts-players':
      show(renderSproutsPlayers(store));
      break;
    case 'sprouts-player-details': {
      const html = renderSproutsPlayerDetails(store, route.playerId);
      if (!html) redirect('/games/sprouts/players');
      else show(html);
      break;
    }
    case 'sprouts-rules':
      show(renderSproutsRules());
      break;
    case 'hangman-menu':
      show(renderHangmanMenu(hangmanStore.active, store.settings), mountHangmanMenuIcon);
      break;
    case 'hangman-enter':
      show(
        renderHangmanWordEntry(
          hangmanStore.last[hangmanStore.proposer ?? 0],
          hangmanStore.proposer ?? 0,
          store.settings,
        ),
      );
      break;
    case 'hangman-game':
      hangmanGame = hydrateHangmanGame(hangmanStore.active);
      if (!hangmanGame) {
        redirect(hangmanStore.completed ? '/games/hangman/game-over' : '/games/hangman');
      } else show(renderHangmanGame(hangmanGame, false, store.settings));
      break;
    case 'hangman-game-over':
      hangmanGame = hydrateHangmanGame(hangmanStore.completed);
      if (!hangmanGame) redirect('/games/hangman');
      else showHangmanGameOver(hangmanGame);
      break;
    case 'hangman-players':
      show(renderHangmanPlayers(store));
      break;
    case 'hangman-player-details': {
      const html = renderHangmanPlayerDetails(store, route.playerId);
      if (!html) redirect('/games/hangman/players');
      else show(html);
      break;
    }
    case 'hangman-rules':
      show(renderHangmanRules());
      break;
    case 'settings':
      show(
        renderSettings(store.settings, {
          vibrationSupported: typeof navigator.vibrate === 'function',
        }),
      );
      if (history.state?.dataImported) {
        const state = { ...history.state };
        delete state.dataImported;
        history.replaceState(state, '');
        showImportStatus('settings.importSuccess');
      }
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

function setupContext(route = routeFromHash(location.hash)) {
  const match = /^\/games\/([^/]+)\/setup\/player-([12])$/.exec(route.path);
  const game = match && gameById(match[1]);
  if (!game) return null;
  const flow = playerSetupFlows[game.id];
  return {
    ...flow,
    index: Number(match[2]) - 1,
    draft: flow.getDraft(),
    fields: game.playerSetup,
    path: `${game.entryPath}/setup`,
    menuAction: `${gameActionPrefix(game.id)}menu`,
  };
}

function saveDraft({ draft, gameStore, draftKey = 'draft' }) {
  gameStore[draftKey] = draft.map((player) => ({ ...player }));
  save();
}

function showPlayerSetupFor(gameId) {
  const { name, color } = gameById(gameId).playerSetup;
  return !store.settings.skipPlayerSetup && (name || color);
}

function beginPlayerSetup(gameId) {
  const flow = playerSetupFlows[gameId];
  saveDraft({ ...flow, draft: flow.getDraft() });
  if (showPlayerSetupFor(gameId)) {
    navigate(`${gameById(gameId).entryPath}/setup/player-1`);
  } else {
    flow.finish();
  }
}

function updateSetupColorSelection(context) {
  document.querySelectorAll('[data-color]').forEach((swatch) => {
    const selected = swatch.dataset.color === context.draft[context.index].color;
    swatch.setAttribute('aria-pressed', selected);
    swatch.textContent = selected ? '✓' : '';
  });
}

function playersForGame(gameId, draft, retainColor = false) {
  return registerPlayers(store.players, draft, { ...gameById(gameId).playerSetup, retainColor });
}

function alignTicTacToeSession(players) {
  ticTacToeStore.session = ticTacToeSessionForPlayers(ticTacToeStore.session, players);
}

function persistGame() {
  dotsStore.active = game;
  save();
}

function changePlayerColor(index, color) {
  if (!syncPlayerColor({ store, gameStore: dotsStore, draft, game, index, color })) return;
  openColorSelectors.delete(index);
  persistGame();
  show(renderGame(game, store.settings, '', 0, openColorSelectors));
}

function changeTicTacToePlayerColor(index, color) {
  if (
    !syncPlayerColor({
      store,
      gameStore: ticTacToeStore,
      draft: ticTacToeDraft,
      game: ticTacToeGame,
      index,
      color,
    })
  ) {
    return;
  }
  openTicTacToeColorSelectors.delete(index);
  ticTacToeStore.active = ticTacToeGame;
  save();
  show(
    renderTicTacToeGame(
      ticTacToeGame,
      ticTacToeStore.session,
      false,
      openTicTacToeColorSelectors,
      null,
      store.settings,
    ),
  );
}

function changeHexPlayerColor(index, color) {
  if (
    !syncPlayerColor({
      store,
      gameStore: hexStore,
      draft: hexDraft,
      game: hexGame,
      index,
      color,
    })
  )
    return;
  openHexColorSelectors.delete(index);
  hexStore.active = hexGame;
  save();
  show(renderHexGame(hexGame, store.settings, false, openHexColorSelectors));
}

function changeSproutsPlayerColor(index, color) {
  if (
    !syncPlayerColor({
      store,
      gameStore: sproutsStore,
      draft: sproutsDraft,
      game: sproutsGame,
      index,
      color,
    })
  )
    return;
  openSproutsColorSelectors.delete(index);
  sproutsStore.active = sproutsGame;
  save();
  show(
    renderSproutsGame(
      sproutsGame,
      store.settings,
      openSproutsColorSelectors,
      false,
      sproutsSelectedSpot,
    ),
  );
}

function showHexGameOver(currentGame, focusSide = 0, focusAction = null) {
  openHexColorSelectors.clear();
  resultActionPending = false;
  resultFocusSide = focusSide;
  resultReturnFocus = null;
  show(renderHexGame(currentGame, store.settings, true));
  const dialog = prepareResultDialog(document.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction
      ? dialog.querySelector(`[data-action="${focusAction}"][data-i="${focusSide}"]`)
      : dialog,
  );
}

function showSproutsGameOver(currentGame, focusSide = 0, focusAction = null) {
  openSproutsColorSelectors.clear();
  sproutsSelectedSpot = null;
  sproutsFeedbackKey = null;
  resultActionPending = false;
  resultFocusSide = focusSide;
  resultReturnFocus = null;
  show(renderSproutsGame(currentGame, store.settings, new Set(), true));
  const dialog = prepareResultDialog(document.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction
      ? dialog.querySelector(`[data-action="${focusAction}"][data-i="${focusSide}"]`)
      : dialog,
  );
}

function resetGameOptions(dialog) {
  const gameId = dialog.dataset.optionsGame;
  const fromMenu = dialog.dataset.optionsMenu === 'true';
  const options =
    gameId === gameIds.battleship
      ? battleshipDialogOptions(
          fromMenu ? battleshipStore.options : battleshipStore.active.options,
          { fromMenu },
        )
      : gameId === gameIds.rabbitRace
        ? rabbitDialogOptions(rabbitRaceStore.options, { fromMenu })
        : { gameId, fromMenu };
  dialog.innerHTML = renderGameOptions(store.settings, {
    ...options,
    activeGames: fromMenu ? undefined : activeGamesFor(store),
  });
}

function restartDetails(gameId) {
  switch (gameId) {
    case gameIds.dotsAndBoxes:
      return [game.players, Object.keys(game.edges).length > 0, 'game.restartWarning'];
    case gameIds.ticTacToe:
      return [
        ticTacToeGame.players,
        ticTacToeGame.board.some((cell) => cell !== null),
        'ttt.restartWarning',
      ];
    case gameIds.hex:
      return [hexGame.players, hexGame.firstMove !== null, 'hex.restartWarning'];
    case gameIds.sprouts:
      return [sproutsGame.players, sproutsGame.curves.length > 0, 'sprouts.restartWarning'];
    case gameIds.fourInARow:
      return [fourStore.active.players, fourStore.active.moves.length > 0, 'four.restartWarning'];
    case gameIds.racetrack:
      return [
        racetrackStore.active.players,
        racetrackStore.active.moves.length > 0,
        'race.restartWarning',
      ];
    case gameIds.rabbitRace:
      return [
        rabbitRaceStore.active.players,
        rabbitRaceStore.active.actions.length > 0,
        'game.restartWarning',
      ];
    case gameIds.paperSoccer:
      return [
        paperSoccerStore.active.players,
        paperSoccerStore.active.moves.length > 0,
        'soccer.restartWarning',
      ];
    case gameIds.hangman:
      return [
        hydrateHangmanGame(hangmanStore.active)?.players ?? hangmanStore.last,
        Boolean(hangmanStore.active || app.querySelector('#hangman-word')?.value),
        'hangman.restartWarning',
      ];
    case gameIds.battleship:
      return [
        battleshipStore.players ?? defaultBattleshipPlayers,
        battleship.hasPlacementProgress,
        'battleship.restartWarning',
      ];
  }
}

function showRestartConfirmation(dialog) {
  const [players, , warning] = restartDetails(dialog.dataset.optionsGame);
  dialog.innerHTML = renderRestartConfirmation(players, restartApprovals, warning);
  const nextPlayer = [0, 1].find((index) => !restartApprovals.has(index));
  const target = restartApprovals.size
    ? dialog.querySelector(`[data-action="confirm-restart"][data-i="${nextPlayer}"]`)
    : dialog.querySelector('[data-action="cancel-restart"]');
  target?.focus();
}

function restartMatch(gameId) {
  restartApprovals.clear();
  clearFinishTimer();
  switch (gameId) {
    case gameIds.dotsAndBoxes:
      game.restart();
      dotsStore.active = game;
      break;
    case gameIds.ticTacToe:
      ticTacToeGame.restart();
      ticTacToeStore.active = ticTacToeGame;
      break;
    case gameIds.hex:
      hexGame.restart();
      hexStore.active = hexGame;
      break;
    case gameIds.sprouts:
      sproutsGame.restart();
      sproutsSelectedSpot = null;
      sproutsFeedbackKey = null;
      sproutsDrawing = null;
      sproutsStore.active = sproutsGame;
      break;
    case gameIds.fourInARow: {
      const { first, players } = fourStore.active;
      fourStore.active = { ...createFourInARow(first), players };
      break;
    }
    case gameIds.racetrack: {
      const { first, track, players } = racetrackStore.active;
      racetrackStore.active = { ...createRacetrackGame(first, track), players };
      racetrackNotice = undefined;
      openRacetrackColorSelectors.clear();
      break;
    }
    case gameIds.rabbitRace: {
      const { players, first, initialBushes, difficulty, drawBushes } = rabbitRaceStore.active;
      rabbitRaceStore.active = {
        ...createRabbitRace(first, initialBushes, difficulty, drawBushes),
        players,
      };
      break;
    }
    case gameIds.paperSoccer: {
      const { players, first } = paperSoccerStore.active;
      paperSoccerStore.active = { ...createPaperSoccerGame(first), players };
      openPaperSoccerColorSelectors.clear();
      break;
    }
    case gameIds.hangman: {
      const active = hydrateHangmanGame(hangmanStore.active);
      if (active) {
        hangmanStore.proposer = active.proposer;
        hangmanStore.last = active.players.map((player) => ({ ...player }));
      }
      delete hangmanStore.active;
      hangmanGame = null;
      save();
      redirect('/games/hangman/enter');
      return;
    }
    case gameIds.battleship:
      battleshipBattle.leave();
      battleship.start();
      showBattleshipPlacement(battleship.view(), true);
      break;
  }
  if (gameId !== gameIds.battleship) {
    save();
    renderRoute();
  }
  app.querySelector('[data-action="open-game-options"]')?.focus();
}

function startGame(size) {
  clearFinishTimer();
  draft = playersForGame(gameIds.dotsAndBoxes, draft, true);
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

function startTicTacToeGame() {
  clearFinishTimer();
  openTicTacToeColorSelectors.clear();
  ticTacToeDraft = playersForGame(gameIds.ticTacToe, ticTacToeDraft, true);
  ticTacToeStore.last = ticTacToeDraft.map((player) => ({ ...player }));
  alignTicTacToeSession(ticTacToeDraft);
  delete ticTacToeStore.draft;
  delete ticTacToeStore.completed;
  ticTacToeGame = new TicTacToeGame(ticTacToeDraft.map((player) => ({ ...player })));
  ticTacToeStore.active = ticTacToeGame;
  save();
  navigate('/games/tic-tac-toe/play');
}

function startHexGame(size) {
  clearFinishTimer();
  openHexColorSelectors.clear();
  hexDraft = playersForGame(gameIds.hex, hexDraft, true);
  hexStore.last = hexDraft.map((player) => ({ ...player }));
  delete hexStore.draft;
  delete hexStore.completed;
  hexGame = new HexGame(
    size,
    hexDraft.map((player) => ({ ...player })),
  );
  hexStore.active = hexGame;
  save();
  navigate('/games/hex/play');
}

function startSproutsGame(spotCount) {
  clearFinishTimer();
  openSproutsColorSelectors.clear();
  sproutsDraft = playersForGame(gameIds.sprouts, sproutsDraft, true);
  sproutsStore.last = sproutsDraft.map((player) => ({ ...player }));
  delete sproutsStore.draft;
  delete sproutsStore.completed;
  sproutsGame = new SproutsGame(
    spotCount,
    sproutsDraft.map((player) => ({ ...player })),
  );
  sproutsSelectedSpot = null;
  sproutsFeedbackKey = null;
  sproutsStore.active = sproutsGame;
  save();
  navigate('/games/sprouts/play');
}

async function findRacetrackTrack(first, previousTrack, button) {
  if (racetrackGeneration || !button) return null;
  const controller = new AbortController();
  racetrackGeneration = controller;
  const { signal } = controller;
  const dialog = button.closest('#game-result');
  const cancel = () => controller.abort();
  dialog?.addEventListener('cancel', cancel);
  dialog?.addEventListener('close', cancel);
  const label = button.textContent;
  const hash = location.hash;
  button.disabled = true;
  button.textContent = t('race.generating');
  button.setAttribute('aria-busy', 'true');

  try {
    const requestSeed = Math.floor(Math.random() * 0x100000000);
    const track = await requestTrack({ requestSeed, previousTrack, first }, signal);
    return !signal.aborted && location.hash === hash && button.isConnected ? track : null;
  } catch {
    if (!signal.aborted && location.hash === hash && button.isConnected) {
      alert(t('race.generationFailed'));
    }
    return null;
  } finally {
    racetrackGeneration = undefined;
    dialog?.removeEventListener('cancel', cancel);
    dialog?.removeEventListener('close', cancel);
    button.removeAttribute('aria-busy');
    button.textContent = label;
    button.disabled = false;
    if (dialog?.isConnected) {
      resultActionPending = false;
      dialog
        .querySelectorAll('[data-result-action]')
        .forEach((control) => (control.disabled = false));
    }
  }
}

async function startRacetrackGame() {
  if (racetrackGeneration) return;
  if (racetrackStore.active && !confirm(t('game.replaceUnfinished'))) return;
  const draftPlayers = racetrackDraft.map((player) => ({ ...player }));
  const first = Math.random() < 0.5 ? 0 : 1;
  const previous = racetrackStore.active ?? racetrackStore.completed;
  const button = app.querySelector(
    '[data-action="continue"][data-i="1"], [data-action="racetrack-new"]',
  );
  const track = await findRacetrackTrack(first, previous?.track, button);
  if (!track) return;

  const players = playersForGame(gameIds.racetrack, draftPlayers, true);
  racetrackStore.last = players.map((player) => ({ ...player }));
  delete racetrackStore.draft;
  beginRacetrackRound(players, first, track);
}

async function startRacetrackNewTrack(button) {
  const previous = racetrackStore.completed;
  if (!previous) return;
  const first = 1 - previous.first;
  const track = await findRacetrackTrack(first, previous.track, button);
  if (track && racetrackStore.completed === previous) {
    beginRacetrackRound(previous.players, first, track);
  }
}

function beginRacetrackRound(players, first, track) {
  const game = { ...createRacetrackGame(first, track), players };
  clearFinishTimer();
  racetrackNotice = undefined;
  delete racetrackStore.completed;
  racetrackStore.active = game;
  openRacetrackColorSelectors.clear();
  save();
  navigate(`${racetrackPath}/play`);
}

function showRacetrackGame(game, keyboard = false, crashed = []) {
  if (crashed.length) {
    racetrackNotice = {
      players: crashed,
      next: game.done ? null : game.turn,
      expires: performance.now() + racetrackNoticeDuration,
    };
  }
  if (racetrackNotice?.expires <= performance.now()) racetrackNotice = undefined;
  show(
    renderRacetrack(game, store.settings, openRacetrackColorSelectors, {
      notice: racetrackNotice,
    }),
  );
  if (racetrackNotice) {
    racetrackCrashTimer = setTimeout(() => {
      racetrackNotice = undefined;
      app.querySelectorAll('[data-race-notice]').forEach((notice) => notice.remove());
    }, racetrackNotice.expires - performance.now());
  }
  if (keyboard) {
    const target = app.querySelector('[data-race-target], .race-game .result-summary');
    (target ?? app.querySelector('[data-action="open-game-options"]'))?.focus({
      preventScroll: true,
    });
  }
}

function showRacetrackGameOver(game, focusSide = game.winner ?? game.first, focusAction = null) {
  resultActionPending = false;
  resultFocusSide = focusSide;
  resultReturnFocus = null;
  show(
    renderRacetrack(game, store.settings, new Set(), {
      gameOver: true,
      history: racetrackStore.history,
    }),
  );
  const dialog = prepareResultDialog(app.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction
      ? dialog.querySelector(`[data-action="${focusAction}"][data-i="${focusSide}"]`)
      : dialog,
  );
}

function moveRacetrack(destination, keyboard) {
  const game = racetrackStore.active;
  if (
    !game ||
    routeFromHash(location.hash).name !== 'racetrack-game' ||
    app.querySelector('dialog[open]')
  )
    return;
  let next = playRacetrackMove(game, destination);
  if (!next) return;

  const crashed = [];
  while (!next.done && !racetrackMoves(next).length) {
    crashed.push(next.turn);
    next = crashRacetrack(next);
  }
  if (next.done) {
    completeGameStore(racetrackStore, next, {
      players: next.players.map((player) => ({ ...player })),
      winnerId: next.winner === null ? null : next.players[next.winner].id,
      date: new Date().toISOString(),
    });
  } else {
    racetrackStore.active = next;
  }
  save();
  audio.playMove(Number(next.done), 'racetrackMoveSound');
  showRacetrackGame(next, keyboard, crashed);
  if (!next.done) return;

  clearFinishTimer();
  finishTimer = setTimeout(
    () => {
      if (
        routeFromHash(location.hash).name === 'racetrack-game' &&
        racetrackStore.completed === next
      ) {
        redirect(`${racetrackPath}/game-over`);
      }
    },
    crashed.length ? racetrackNoticeDuration : resultRevealDelay,
  );
}

function startFourInARow() {
  const previous = fourStore.active ?? fourStore.completed;
  const first = previous ? 1 - previous.first : Number(Math.random() >= 0.5);
  const players = playersForGame(gameIds.fourInARow, fourDraft, true);
  fourStore.last = players.map((player) => ({ ...player }));
  delete fourStore.draft;
  beginFourInARowRound(players, first);
}

function beginFourInARowRound(players, first) {
  clearFinishTimer();
  fourStore.session = ticTacToeSessionForPlayers(fourStore.session, players);
  fourStore.active = { ...createFourInARow(first), players };
  delete fourStore.completed;
  save();
  navigate(`${fourPath}/play`);
}

function showFourInARowInk(game, open = false) {
  const openColorSelectors = new Set(open ? [game.turn] : []);
  show(renderFourInARow(game, store.settings, { openColorSelectors }));
  app.querySelector('.four-player .color-trigger')?.focus({ preventScroll: true });
}

function changeFourInARowColor(index, color) {
  const game = fourStore.active;
  if (!game || fourDrop || game.turn !== index) return;
  if (!syncPlayerColor({ store, gameStore: fourStore, draft: fourDraft, game, index, color })) {
    return;
  }
  save();
  showFourInARowInk(game);
}

function showFourInARowResult(game, focusAction) {
  resultActionPending = false;
  resultFocusSide = game.winner ?? game.turn;
  resultReturnFocus = null;
  show(renderFourInARow(game, store.settings, { gameOver: true }));
  const dialog = prepareResultDialog(app.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction ? dialog.querySelector(`[data-action="${focusAction}"]`) : dialog,
  );
}

function cancelFourDrop() {
  if (!fourDrop) return;
  clearTimeout(fourDrop.impactTimer);
  fourDrop.animation.cancel();
  fourDrop = undefined;
}

function animateFourDrop(board, column, row, speed, onSettle) {
  board.setAttribute('data-dropping', '');
  positionDropPreview(board, column, row);
  board.querySelector('[data-four-target]')?.setAttribute('visibility', 'hidden');
  const height = landingY(row) - launchY;
  const fall = (430 * Math.sqrt(height / (landingY(fourRows - 1) - launchY))) / speed;
  const { frames, duration } = fallKeyframes(height, fall);
  const animation = board
    .querySelector('[data-four-falling-mark]')
    .animate(frames, { duration, fill: 'forwards' });
  let hit = false;
  function impact() {
    if (hit) return;
    hit = true;
    audio.playFourImpact(row === fourRows - 1);
  }
  function settle() {
    if (fourDrop?.animation !== animation) return;
    impact();
    cancelFourDrop();
    board.removeAttribute('data-dropping');
    onSettle();
  }
  fourDrop = { animation, settle, impactTimer: setTimeout(impact, fall) };
  animation.onfinish = settle;
}

function moveFourInARow(column, keyboard) {
  const game = fourStore.active;
  if (
    !game ||
    fourDrop ||
    routeFromHash(location.hash).name !== 'four-in-a-row-game' ||
    app.querySelector('dialog[open]')
  )
    return;
  const next = playFourInARow(game, column);
  if (!next) return;
  const row = fourLandingRow(game, column);
  if (next.done) {
    if (next.winner === null) fourStore.session.draws++;
    else fourStore.session.wins[next.winner]++;
    completeGameStore(fourStore, next, {
      players: next.players.map((player) => ({ ...player })),
      winnerId: next.winner === null ? null : next.players[next.winner].id,
      date: new Date().toISOString(),
    });
  } else {
    fourStore.active = next;
  }
  save();

  function settle() {
    if (routeFromHash(location.hash).name !== 'four-in-a-row-game') return;
    audio.vibrate(next.winner === null ? 12 : 35);
    if (next.winner !== null) audio.playScoreTone('fourInARowMoveSound');
    show(renderFourInARow(next, store.settings, { changedTurn: !next.done }));
    if (keyboard && !next.done) {
      app.querySelector(`[data-four-column="${column}"]`)?.focus({ preventScroll: true });
    }
    if (next.done) {
      playFourWinningLine();
      finishTimer = setTimeout(() => {
        if (
          routeFromHash(location.hash).name === 'four-in-a-row-game' &&
          fourStore.completed === next
        ) {
          redirect(`${fourPath}/game-over`);
        }
      }, resultRevealDelay);
    }
  }

  if (reducedMotion.matches) {
    audio.playFourImpact(row === fourRows - 1);
    settle();
    return;
  }
  animateFourDrop(app.querySelector('.four-board'), column, row, 1, settle);
}

function startPaperSoccerGame() {
  if (paperSoccerStore.active && !confirm(t('game.replaceUnfinished'))) return;
  const players = playersForGame(gameIds.paperSoccer, paperSoccerDraft, true);
  paperSoccerStore.last = players.map((player) => ({ ...player }));
  delete paperSoccerStore.draft;
  beginPaperSoccerRound(players, Math.random() < 0.5 ? 0 : 1);
}

function beginPaperSoccerRound(players, first) {
  clearFinishTimer();
  delete paperSoccerStore.completed;
  paperSoccerStore.active = { ...createPaperSoccerGame(first), players };
  openPaperSoccerColorSelectors.clear();
  save();
  navigate(`${paperSoccerPath}/play`);
}

function startRabbitRace(previous) {
  const entry = store.games.rabbitRace;
  if (!previous && entry.active && !confirm(t('game.replaceUnfinished'))) return;
  const players = previous?.players ?? playersForGame(gameIds.rabbitRace, rabbitRaceDraft, true);
  entry.last = players.map((player) => ({ ...player }));
  delete entry.draft;
  const first = previous ? 1 - previous.first : 0;
  const difficulty = previous?.difficulty ?? entry.options.difficulty;
  const drawBushes = previous?.drawBushes ?? entry.options.drawBushes;
  entry.active = {
    ...createRabbitRace(first, generateRabbitBoard(difficulty), difficulty, drawBushes),
    players: entry.last,
  };
  entry.completed = null;
  save();
  navigate(rabbitRacePath + '/play');
}

function playRabbitBush() {
  const paths = app.querySelectorAll('.rabbit-just-drawn path');
  if (!paths.length) return;
  const duration = 75;
  rabbitBushStrokes = animateStrokeSequence(
    Array.from(paths, (path) => ({
      path,
      duration,
      sound: () => audio.playPencilStroke('rabbitRaceMoveSound', { duration, volume: 0.55 }),
    })),
    { reducedMotion: reducedMotion.matches },
  );
}

function showRabbitRace(game, focus, options) {
  show(renderRabbitRace(game, store.settings, { activeGames: activeGamesFor(store), ...options }));
  playRabbitBush();
  if (focus) app.querySelector(focus)?.focus({ preventScroll: true });
  scheduleRabbitHandover(game, Boolean(focus), options?.hop);
}

function showRabbitResult(game, side = game.winner ?? game.first, action) {
  resultActionPending = false;
  resultFocusSide = side;
  resultReturnFocus = null;
  show(renderRabbitRace(game, store.settings));
  const dialog = prepareResultDialog(app.querySelector('#game-result'));
  openResultDialog(
    dialog,
    action ? dialog.querySelector(`[data-action="${action}"][data-i="${side}"]`) : dialog,
  );
}

function scheduleRabbitHandover(game, focus = false, hop) {
  clearTimeout(rabbitHandoverTimer);
  if (game.phase !== 'handover') return;
  rabbitHandoverTimer = setTimeout(() => {
    const entry = store.games.rabbitRace;
    if (entry.active !== game || routeFromHash(location.hash).name !== 'rabbit-race-game') return;
    const next = endRabbitTurn(game);
    const action = game.actions.at(-1);
    const drawnBush = action?.type === 'bush' ? action.point : undefined;
    if (next.done) {
      const players = ensureRegisteredGamePlayers(next, store.players, (_, index, draft) =>
        registerPlayer(store.players, draft, index, { color: true, retainColor: true }),
      );
      completeGameStore(entry, next, {
        date: new Date().toISOString(),
        players: players.map((player) => ({ ...player })),
        winnerId: next.winner === null ? null : players[next.winner].id,
        difficulty: next.difficulty,
      });
      save();
      redirect(rabbitRacePath + '/game-over');
    } else {
      entry.active = next;
      save();
      showRabbitRace(next, focus ? '[data-action="rabbit-race-roll"]' : undefined, {
        drawnBush,
        hop,
      });
    }
  }, 0);
}

function startRabbitRoll() {
  const entry = store.games.rabbitRace;
  const game = entry.active;
  if (game?.phase !== 'roll' || routeFromHash(location.hash).name !== 'rabbit-race-game') return;
  const value = rollD6();
  const next = rollRabbitDie(game, value);
  entry.active = next;
  save();

  const rolling = !reducedMotion.matches;
  const board = '[data-rabbit-board]';
  const chooseMove = '[data-action="rabbit-race-choose-move"]';
  const revealRoll = '[data-action="rabbit-race-reveal-roll"]';
  const focus = next.phase === 'choose' ? chooseMove : board;
  showRabbitRace(next, rolling && next.phase === 'choose' ? revealRoll : focus, { rolling });
  if (!rolling) return;
  const button = app.querySelector(revealRoll);
  const frames = button.querySelector('[data-die-frames]');
  const panel = button.closest('.rabbit-panel');
  rabbitDieAnimation = animateDie(frames, value, () => {
    const focused = document.activeElement === button;
    panel.querySelector('[data-rabbit-die-result]').hidden = false;
    panel.querySelector('[data-rabbit-roll-status]').hidden = false;
    panel.querySelector('[data-rabbit-rolling-status]').remove();
    const actions = panel.querySelector('.rabbit-bush-actions');
    if (actions) actions.hidden = false;
    button.remove();
    rabbitDieAnimation = undefined;
    if (focused) app.querySelector(focus)?.focus({ preventScroll: true });
  });
}

function updateRabbitRace(transform, focus) {
  const entry = store.games.rabbitRace;
  const current = entry.active;
  if (!current || routeFromHash(location.hash).name !== 'rabbit-race-game') return;
  const next = transform(current);
  if (next === current) return;
  entry.active = next;
  save();
  const action = next.actions.at(-1);
  let hop;
  if (next.actions.length > current.actions.length && action.type === 'move') {
    audio.playMove(0, 'rabbitRaceMoveSound');
    if (!reducedMotion.matches) hop = { previous: current, startedAt: performance.now() };
  }
  showRabbitRace(next, typeof focus === 'function' ? focus(next) : focus, { hop });
}

function showPaperSoccerGame(game, keyboard = false, animate = false) {
  show(renderPaperSoccerGame(game, store.settings, openPaperSoccerColorSelectors, { animate }));
  const bounce = app.querySelector('[data-soccer-bounce]');
  if (bounce) {
    paperSoccerBounceTimer = setTimeout(() => {
      bounce.textContent = t('game.yourTurn');
    }, 1400);
  }
  if (keyboard) app.querySelector('[data-action="soccer-move"]')?.focus({ preventScroll: true });
}

function showPaperSoccerGameOver(game, focusSide = game.winner, focusAction = null) {
  resultActionPending = false;
  resultFocusSide = focusSide;
  resultReturnFocus = null;
  show(
    renderPaperSoccerGame(game, store.settings, openPaperSoccerColorSelectors, { gameOver: true }),
  );
  const dialog = prepareResultDialog(app.querySelector('#game-result'));
  openResultDialog(
    dialog,
    focusAction
      ? dialog.querySelector(`[data-action="${focusAction}"][data-i="${focusSide}"]`)
      : dialog,
  );
}

function movePaperSoccer(destination, keyboard) {
  const game = paperSoccerStore.active;
  if (routeFromHash(location.hash).name !== 'paper-soccer-game' || !game) return;
  const next = playPaperSoccerMove(game, destination);
  if (!next) return;

  if (next.done) {
    completeGameStore(paperSoccerStore, next, {
      players: next.players.map((player) => ({ ...player })),
      winnerId: next.players[next.winner].id,
      reason: next.reason,
      date: new Date().toISOString(),
    });
  } else {
    paperSoccerStore.active = next;
  }
  save();
  audio.playMove(Number(next.done), 'paperSoccerMoveSound');
  showPaperSoccerGame(next, keyboard, true);
  if (!next.done) return;

  clearFinishTimer();
  finishTimer = setTimeout(() => {
    if (
      routeFromHash(location.hash).name === 'paper-soccer-game' &&
      paperSoccerStore.completed === next
    ) {
      redirect(`${paperSoccerPath}/game-over`);
    }
  }, resultRevealDelay);
}

function startBattleshipGame() {
  if (battleship.inProgress && !confirm(t('game.replaceUnfinished'))) return;
  battleshipDraft = playersForGame(gameIds.battleship, battleshipDraft);
  battleshipStore.last = battleshipDraft;
  delete battleshipStore.playerDraft;
  battleship.start(battleshipStore.options, battleshipDraft);
  navigate('/games/battleship/play');
}

function prepareHangmanRound() {
  hangmanDraft = playersForGame(gameIds.hangman, hangmanDraft);
  hangmanStore.last = hangmanDraft.map((player) => ({ ...player }));
  delete hangmanStore.draft;
  delete hangmanStore.active;
  delete hangmanStore.completed;
  hangmanGame = null;
  save();
  navigate('/games/hangman/enter');
}

function registerHangmanGamePlayers(currentGame) {
  const players = ensureRegisteredGamePlayers(currentGame, store.players, (_, index, draft) =>
    registerPlayer(store.players, draft, index, { color: false, retainColor: true }),
  );
  hangmanStore.last = players.map((player) => ({ ...player }));
  hangmanDraft = players.map((player) => ({ ...player }));
  return players;
}

function move(edge, reverse = false) {
  if (routeFromHash(location.hash).name !== 'game' || !game) return;
  const [direction, row, column] = edge.split('-');
  const result = game.play(direction, +row, +column);
  if (!result) return;

  persistGame();
  const currentStreak = result.done ? result.ended : game.streak;
  const message = captureMessage(currentStreak - result.count, currentStreak);
  show(renderGame(game, store.settings, message, result.p, openColorSelectors));

  if (game.done) {
    completeGameStore(dotsStore, game, {
      players: game.players,
      scores: game.scores,
      n: game.n,
      date: new Date().toISOString(),
    });
    save();
    clearFinishTimer();
    const completedGame = game;
    finishTimer = setTimeout(() => {
      if (routeFromHash(location.hash).name === 'game' && dotsStore.completed === completedGame) {
        navigate('/games/dots-and-boxes/game-over');
      }
    }, resultRevealDelay);
  }
  playDotsStroke(result.count, reverse);
}

function moveTicTacToe(cell) {
  if (routeFromHash(location.hash).name !== 'tic-tac-toe-game' || !ticTacToeGame) return;
  const result = ticTacToeGame.play(cell);
  if (!result) return;

  ticTacToeStore.active = ticTacToeGame;
  const session = ticTacToeStore.session;
  if (result.done) {
    if (result.draw) session.draws++;
    else {
      const winnerId = ticTacToeGame.players[result.winner].id;
      session.wins[session.playerIds.indexOf(winnerId)]++;
    }
    completeGameStore(ticTacToeStore, ticTacToeGame, {
      players: ticTacToeGame.players.map((player) => ({ ...player })),
      winnerId: result.draw ? null : ticTacToeGame.players[result.winner].id,
      xPlayerId: ticTacToeGame.players[ticTacToeGame.xPlayer].id,
      date: new Date().toISOString(),
    });
  }
  save();
  show(
    renderTicTacToeGame(
      ticTacToeGame,
      session,
      false,
      openTicTacToeColorSelectors,
      null,
      store.settings,
    ),
  );
  playTicTacToeStrokes(cell);
  if (!result.done) return;

  clearFinishTimer();
  const completedGame = ticTacToeGame;
  finishTimer = setTimeout(() => {
    if (
      routeFromHash(location.hash).name === 'tic-tac-toe-game' &&
      ticTacToeStore.completed === completedGame
    ) {
      navigate('/games/tic-tac-toe/game-over');
    }
  }, resultRevealDelay);
}

function moveHex(cell) {
  if (routeFromHash(location.hash).name !== 'hex-game' || !hexGame) return;
  const result = hexGame.play(cell);
  if (!result) return;
  audio.playMove(result.done ? 1 : 0, 'hexMoveSound');
  hexStore.active = hexGame;
  save();
  show(renderHexGame(hexGame, store.settings, false, openHexColorSelectors));
  if (!result.done) return;
  playHexWinningTrace();
  completeGameStore(hexStore, hexGame, {
    players: hexGame.players.map((player) => ({ ...player })),
    winnerId: hexGame.players[hexGame.winner].id,
    size: hexGame.size,
    sides: hexGame.sides.slice(),
    swapDecision: hexGame.swap.decision,
    date: new Date().toISOString(),
  });
  save();
  clearFinishTimer();
  const completedGame = hexGame;
  const winningOrigin = hexGame.winningPath.indexOf(hexGame.lastMove);
  const furthestWinningStep =
    winningOrigin < 0
      ? hexGame.winningPath.length - 1
      : Math.max(winningOrigin, hexGame.winningPath.length - 1 - winningOrigin);
  const revealDelay = reducedMotion.matches
    ? resultRevealDelay
    : Math.max(resultRevealDelay, (furthestWinningStep + 1) * hexWinningStepDuration + 180);
  finishTimer = setTimeout(() => {
    if (routeFromHash(location.hash).name === 'hex-game' && hexStore.completed === completedGame) {
      navigate('/games/hex/game-over');
    }
  }, revealDelay);
}

function sproutsFeedbackForReason(reason) {
  return {
    bounds: 'sprouts.error.bounds',
    crossing: 'sprouts.error.crossing',
    'new-spot': 'sprouts.error.space',
    'no-path': 'sprouts.error.noPath',
    shape: 'sprouts.error.space',
    spot: 'sprouts.error.spot',
  }[reason];
}

function updateSproutsInteraction() {
  document.querySelectorAll('[data-sprouts-spot]').forEach((control) => {
    const selected = +control.dataset.sproutsSpot === sproutsSelectedSpot;
    control.classList.toggle('selected', selected);
    control.setAttribute('aria-pressed', String(selected));
  });
  const instructions = document.querySelector('.sprouts-instructions');
  if (!instructions) return;
  instructions.classList.toggle('error', Boolean(sproutsFeedbackKey));
  instructions.textContent = t(
    sproutsFeedbackKey ??
      (sproutsSelectedSpot === null ? 'sprouts.chooseStart' : 'sprouts.chooseEnd'),
  );
}

function showSproutsFeedback(key) {
  sproutsFeedbackKey = key;
  updateSproutsInteraction();
}

function moveSprouts(startId, endId, points = null) {
  if (routeFromHash(location.hash).name !== 'sprouts-game' || !sproutsGame) return false;
  const prepared = sproutsGame.prepareMove(startId, endId, points);
  if (!prepared.valid) {
    const key = sproutsFeedbackForReason(prepared.reason);
    if (key) showSproutsFeedback(key);
    return false;
  }
  const result = sproutsGame.play(startId, endId, prepared.points);
  if (!result) return false;
  sproutsSelectedSpot = null;
  sproutsFeedbackKey = null;
  audio.playMove(result.done ? 1 : 0, 'sproutsMoveSound');
  sproutsStore.active = sproutsGame;
  save();
  show(renderSproutsGame(sproutsGame, store.settings, openSproutsColorSelectors));
  if (!result.done) return true;

  completeGameStore(sproutsStore, sproutsGame, {
    players: sproutsGame.players.map((player) => ({ ...player })),
    winnerId: sproutsGame.players[sproutsGame.winner].id,
    spotCount: sproutsGame.spotCount,
    moves: sproutsGame.curves.length,
    date: new Date().toISOString(),
  });
  save();
  clearFinishTimer();
  const completedGame = sproutsGame;
  finishTimer = setTimeout(() => {
    if (
      routeFromHash(location.hash).name === 'sprouts-game' &&
      sproutsStore.completed === completedGame
    ) {
      navigate('/games/sprouts/game-over');
    }
  }, resultRevealDelay);
  return true;
}

function selectSproutsSpot(id) {
  if (!sproutsGame?.available(id)) return;
  sproutsFeedbackKey = null;
  if (sproutsSelectedSpot === null) {
    sproutsSelectedSpot = id;
  } else {
    const start = sproutsSelectedSpot;
    if (moveSprouts(start, id)) return;
    sproutsSelectedSpot = start;
  }
  updateSproutsInteraction();
  document
    .querySelector(`[data-sprouts-spot="${sproutsSelectedSpot}"]`)
    ?.focus({ preventScroll: true });
}

function sproutsCoordinates(event) {
  const canvas = document.querySelector('.sprouts-canvas');
  if (!canvas) return null;
  const bounds = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) / bounds.width) * 1000,
    y: ((event.clientY - bounds.top) / bounds.height) * 700,
  };
}

function nearestSproutsSpot(point, currentId = null, pointerType = 'mouse') {
  if (!point || !sproutsGame) return null;
  const canvas = document.querySelector('.sprouts-canvas');
  if (!canvas) return null;
  const width = canvas.getBoundingClientRect().width;
  return nearestAvailableSpot(
    sproutsGame.spots,
    point,
    snapDistanceForCanvas(width, pointerType),
    currentId,
    snapDistanceForCanvas(width, pointerType, true),
  );
}

function setSproutsSnapTarget(id = null) {
  document.querySelectorAll('.sprouts-spot-hit.snap-target').forEach((control) => {
    control.classList.remove('snap-target');
  });
  if (id === null) return;
  document.querySelector(`[data-sprouts-spot="${id}"]`)?.classList.add('snap-target');
}

function exportData() {
  const url = URL.createObjectURL(new Blob([exportStore(store)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'paper-pencil-games-data.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showImportStatus(key) {
  const status = document.querySelector('#import-status');
  if (!status) return;
  status.textContent = t(key);
  status.focus();
}

async function importData(input) {
  const [file] = input.files;
  input.value = '';
  if (!file) return;

  const button = app.querySelector('[data-action="import"]');
  button.disabled = true;
  try {
    const source = await file.text();
    if (!input.isConnected) return;
    const incoming = parseImport(source);
    if (!incoming) {
      showImportStatus('settings.importInvalid');
      return;
    }
    if (!confirm(t('settings.importConfirm'))) return;
    replaceStore(store, incoming);
    history.replaceState({ ...history.state, dataImported: true }, '');
    location.reload();
  } catch {
    if (input.isConnected) showImportStatus('settings.importFailed');
  } finally {
    button.disabled = false;
    if (input.isConnected && document.activeElement === document.body) button.focus();
  }
}

function setHangmanWordRevealed(revealed) {
  const input = document.querySelector('#hangman-word');
  const control = document.querySelector('[data-hangman-reveal]');
  if (!input || !control) return;
  const { selectionStart, selectionEnd, selectionDirection } = input;
  input.type = revealed ? 'text' : 'password';
  input.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
  control.setAttribute('aria-label', t(revealed ? 'hangman.hideWord' : 'hangman.showWord'));
}

app.addEventListener('pointerdown', (event) => {
  const input = document.activeElement;
  if (
    event.button === 0 &&
    input?.id === 'hangman-word' &&
    event.target.closest('[data-hangman-key], [data-hangman-reveal]')
  ) {
    event.preventDefault();
  }
});

app.addEventListener('pointerdown', (event) => {
  const canvas = event.target.closest('.sprouts-canvas');
  if (
    !canvas ||
    event.button !== 0 ||
    routeFromHash(location.hash).name !== 'sprouts-game' ||
    !sproutsGame
  ) {
    return;
  }
  const start = nearestSproutsSpot(sproutsCoordinates(event), null, event.pointerType);
  if (!start || !sproutsGame.available(start.id)) return;
  sproutsDrawing = {
    pointerId: event.pointerId,
    pointerType: event.pointerType,
    startId: start.id,
    startClient: { x: event.clientX, y: event.clientY },
    points: [{ x: start.x, y: start.y }],
    moved: false,
    snapId: null,
  };
  sproutsFeedbackKey = null;
  updateSproutsInteraction();
  canvas.setPointerCapture?.(event.pointerId);
});

app.addEventListener('pointermove', (event) => {
  if (!sproutsDrawing || sproutsDrawing.pointerId !== event.pointerId) return;
  const point = sproutsCoordinates(event);
  if (!point) return;
  const clientDistance = Math.hypot(
    event.clientX - sproutsDrawing.startClient.x,
    event.clientY - sproutsDrawing.startClient.y,
  );
  if (clientDistance < 8) return;
  event.preventDefault();
  if (!sproutsDrawing.moved) {
    sproutsSelectedSpot = null;
    updateSproutsInteraction();
  }
  sproutsDrawing.moved = true;
  const snapped = nearestSproutsSpot(point, sproutsDrawing.snapId, sproutsDrawing.pointerType);
  sproutsDrawing.snapId = snapped?.id ?? null;
  setSproutsSnapTarget(sproutsDrawing.snapId);
  const previous = sproutsDrawing.points.at(-1);
  if (Math.hypot(point.x - previous.x, point.y - previous.y) >= 8) {
    sproutsDrawing.points.push(point);
  }
  const previewPoints = snapped
    ? [...sproutsDrawing.points, { x: snapped.x, y: snapped.y }]
    : sproutsDrawing.points;
  document
    .querySelector('[data-sprouts-preview]')
    ?.setAttribute('d', sproutsPathData(previewPoints));
});

app.addEventListener('pointerup', (event) => {
  if (!sproutsDrawing || sproutsDrawing.pointerId !== event.pointerId) return;
  const drawing = sproutsDrawing;
  sproutsDrawing = null;
  setSproutsSnapTarget();
  event.preventDefault();
  suppressSproutsClick = true;
  setTimeout(() => (suppressSproutsClick = false));
  if (!drawing.moved) {
    selectSproutsSpot(drawing.startId);
    return;
  }
  const end =
    (drawing.snapId === null ? null : sproutsGame.spot(drawing.snapId)) ??
    nearestSproutsSpot(sproutsCoordinates(event), null, drawing.pointerType);
  if (end) {
    drawing.points.push({ x: end.x, y: end.y });
    if (moveSprouts(drawing.startId, end.id, drawing.points)) return;
  } else {
    showSproutsFeedback('sprouts.error.endpoint');
  }
  document.querySelector('[data-sprouts-preview]')?.setAttribute('d', '');
});

app.addEventListener('pointercancel', () => {
  sproutsDrawing = null;
  setSproutsSnapTarget();
  document.querySelector('[data-sprouts-preview]')?.setAttribute('d', '');
});

app.addEventListener('contextmenu', (event) => {
  if (event.target.closest('.sprouts-canvas')) event.preventDefault();
});

function updateHangmanWordEntry(feedbackKey = '') {
  const input = app.querySelector('#hangman-word');
  const feedback = app.querySelector('#hangman-word-status');
  const submit = input.form.querySelector('.hangman-confirm');
  const count = input.value.length;
  const limit = input.maxLength;
  const invalidWord = feedbackKey === 'hangman.invalidWord';
  let messageKey = feedbackKey;
  if (!messageKey) {
    if (count === 0) messageKey = 'hangman.wordRange';
    else if (count < 3) messageKey = 'hangman.tooShort';
    else if (count === limit) messageKey = 'hangman.limitReached';
    else messageKey = 'hangman.entryCount';
  }
  submit.disabled = count < 3 || count > limit || invalidWord;
  if (invalidWord) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  feedback.toggleAttribute('data-error', feedbackKey === 'hangman.overLimit');
  const message = t(messageKey, { count, limit });
  if (feedback.textContent !== message) feedback.textContent = message;
}

app.addEventListener('input', (event) => {
  if (event.target.id === 'hangman-word') {
    updateHangmanWordEntry();
  }
  if (event.target.id !== 'name') return;
  const context = setupContext();
  if (!context?.fields.name) return;
  context.draft[context.index].name = event.target.value;
  if (event.target.value) delete context.draft[context.index].autoPlayer;
  else context.draft[context.index].autoPlayer = context.index + 1;
  saveDraft(context);
});

app.addEventListener('submit', (event) => {
  if (event.target.dataset.form !== 'hangman-word') return;
  event.preventDefault();
  setHangmanWordRevealed(false);
  const word = new FormData(event.target).get('word');
  try {
    const players = hangmanStore.last.map((player) => ({ ...player }));
    hangmanGame = new HangmanGame(word, players, hangmanStore.proposer ?? 0);
    hangmanStore.active = hangmanGame;
    save();
    navigate('/games/hangman/play');
  } catch {
    updateHangmanWordEntry('hangman.invalidWord');
  }
});

app.addEventListener('change', (event) => {
  if (event.target.matches('input[name="rabbit-paths"]:checked')) {
    const difficulty = event.target.value;
    if (validDifficulty(difficulty)) {
      rabbitRaceStore.options.difficulty = difficulty;
      save();
    }
  }
  if (event.target.matches('input[name="battleship-board-size"]:checked')) {
    const dialog = event.target.closest(
      'dialog[data-options-game="battleship"][data-options-menu="true"][open]',
    );
    const size = Number(event.target.value);
    if (!dialog || !battleshipSizes.includes(size)) return;
    battleshipStore.options.size = size;
    save();
    dialog.querySelector('[data-battleship-fleet-preview]').innerHTML =
      renderBattleshipFleetPreview(size);
    return;
  }
  if (event.target.id === 'import-file') {
    importData(event.target);
    return;
  }
  if (event.target.id === 'name') {
    const context = setupContext();
    if (!context?.fields.name) return;
    context.draft[context.index].name = event.target.value.trim();
    if (context.fields.color) {
      resolveDraftPlayer(store.players, context.draft, context.index);
      updateSetupColorSelection(context);
    }
    saveDraft(context);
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
  if (key === 'paper') {
    const paper = store.settings.paper;
    document.documentElement.dataset.paper = paper;
    app.querySelector('.paper-toggle .paper-swatch').dataset.paper = paper;
    app.querySelector('#settings-paper-name').textContent = t(`settings.paper.${paper}`);
    return;
  }
  if (key === 'sound') {
    const ambient = app.querySelector('[data-setting="ambient"]');
    ambient.disabled = !store.settings.sound;
    ambient.setAttribute('aria-describedby', ambientDescriptionIds(store.settings.sound));
    app.querySelector('#settings-sound-disabled').hidden = store.settings.sound;
  }
  applyTheme();
  audio.ambience();
});

app.addEventListener('keydown', (event) => {
  const { action, hangmanReveal } = event.target.dataset;
  if (
    event.key === 'Enter' &&
    event.repeat &&
    (action === 'confirm-restart' || hangmanReveal !== undefined)
  ) {
    event.preventDefault();
    return;
  }
  if (
    event.key === 'Escape' &&
    fourStore.active &&
    !fourDrop &&
    !app.querySelector('dialog[open]') &&
    app.querySelector('#four-color-selector')
  ) {
    event.preventDefault();
    showFourInARowInk(fourStore.active);
    return;
  }
  if (event.key === 'Escape' && replayState && !document.querySelector('dialog[open]')) {
    event.preventDefault();
    returnToReplayResults();
    return;
  }
  if (
    event.key === 'Escape' &&
    routeFromHash(location.hash).name === 'sprouts-game' &&
    sproutsSelectedSpot !== null &&
    !document.querySelector('dialog[open]')
  ) {
    event.preventDefault();
    sproutsSelectedSpot = null;
    show(renderSproutsGame(sproutsGame, store.settings, openSproutsColorSelectors));
    return;
  }
  if (event.target.dataset.edge && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    move(event.target.dataset.edge);
  }
  if (event.target.dataset.hexCell && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    moveHex(+event.target.dataset.hexCell);
  }
  if (event.target.dataset.sproutsSpot && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    selectSproutsSpot(+event.target.dataset.sproutsSpot);
  }
});

window.addEventListener('blur', () => setHangmanWordRevealed(false));
window.addEventListener('pagehide', () => setHangmanWordRevealed(false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) setHangmanWordRevealed(false);
});

app.addEventListener('click', (event) => {
  if (event.target.matches('dialog.game-options, .game-options-layout, .game-options-scroll')) {
    const dialog = event.target.closest('dialog');
    dialog.close();
    return;
  }

  const element = event.target.closest(
    '[data-action],[data-color],[data-game-color],[data-ttt-game-color],[data-four-game-color],[data-rabbit-game-color],[data-hex-game-color],[data-sprouts-game-color],[data-size],[data-hex-size],[data-sprouts-spots],[data-sprouts-spot],[data-edge],[data-cell],[data-hex-cell],[data-player],[data-ttt-player],[data-hex-player],[data-battleship-player],[data-rabbit-race-player],[data-sprouts-player],[data-hangman-player],[data-paper-soccer-player],[data-soccer-color],[data-four-in-a-row-player],[data-racetrack-player],[data-race-color],[data-hangman-letter],[data-hangman-key],[data-hangman-reveal]',
  );
  if (!element || element.disabled) return;
  const data = element.dataset;

  if (data.hangmanReveal !== undefined) {
    setHangmanWordRevealed(app.querySelector('#hangman-word').type === 'password');
    return;
  }

  if (data.hangmanKey) {
    const input = element.form.querySelector('#hangman-word');
    const { selectionStart, selectionEnd } = input;
    const deleting = data.hangmanKey === 'backspace';
    const replacement = deleting ? '' : data.hangmanKey;
    const start =
      deleting && selectionStart === selectionEnd
        ? Math.max(0, selectionStart - 1)
        : selectionStart;
    if (deleting && start === selectionEnd) return;
    if (input.value.length - (selectionEnd - start) + replacement.length > input.maxLength) {
      updateHangmanWordEntry('hangman.overLimit');
      return;
    }
    input.setRangeText(replacement, start, selectionEnd, 'end');
    audio.playKeyPress();
    updateHangmanWordEntry();
    return;
  }

  if (data.hangmanLetter) {
    if (!hangmanGame || hangmanGame.done) return;
    const previousErrors = hangmanGame.errors;
    const outcome = hangmanGame.guess(data.hangmanLetter);
    if (!outcome) return;
    if (outcome.done) {
      registerHangmanGamePlayers(hangmanGame);
      completeGameStore(hangmanStore, hangmanGame, {
        date: new Date().toISOString(),
        players: hangmanGame.players.map((player) => ({ ...player })),
        winnerId: hangmanGame.players[hangmanGame.winner].id,
        proposerId: hangmanGame.players[hangmanGame.proposer].id,
        errors: hangmanGame.errors,
        wordLength: [...hangmanGame.word].length,
      });
      hangmanStore.proposer = 1 - hangmanGame.proposer;
    } else {
      hangmanStore.active = hangmanGame;
    }
    save();
    const wrongGuess = outcome.errors > previousErrors;
    const animateError = wrongGuess && !reducedMotion.matches ? outcome.errors : null;
    show(renderHangmanGame(hangmanGame, false, store.settings, animateError));
    if (wrongGuess) {
      playHangmanStrokes(outcome.errors, outcome.done ? hangmanGame : null);
    } else {
      audio.playKeyPress();
      if (outcome.done) scheduleHangmanResult(hangmanGame);
    }
    return;
  }

  if (element.hasAttribute('data-result-action')) {
    if (resultActionPending) return;
    resultActionPending = true;
    resultFocusSide = +data.i;
    document.querySelectorAll('[data-result-action]').forEach((button) => (button.disabled = true));
  }

  if (data.edge) {
    if (!event.detail) return move(data.edge);
    const midpoint = element.getPointAtLength(element.getTotalLength() / 2);
    const { x, y } = midpoint.matrixTransform(element.getScreenCTM());
    const reverse = data.edge.startsWith('h-') ? event.clientX < x : event.clientY < y;
    return move(data.edge, reverse);
  }
  if (data.cell) return moveTicTacToe(+data.cell);
  if (data.hexCell) return moveHex(+data.hexCell);
  if (data.sproutsSpot) {
    if (suppressSproutsClick) return;
    return selectSproutsSpot(+data.sproutsSpot);
  }
  if (data.player) return navigate(playerPath(data.player));
  if (data.tttPlayer) return navigate(ticTacToePlayerPath(data.tttPlayer));
  if (data.battleshipPlayer) return navigate(battleshipPlayerPath(data.battleshipPlayer));
  if (data.rabbitRacePlayer)
    return navigate(`${rabbitRacePath}/players/${encodeURIComponent(data.rabbitRacePlayer)}`);
  if (data.hexPlayer) return navigate(hexPlayerPath(data.hexPlayer));
  if (data.sproutsPlayer) return navigate(sproutsPlayerPath(data.sproutsPlayer));
  if (data.hangmanPlayer) return navigate(hangmanPlayerPath(data.hangmanPlayer));
  if (data.paperSoccerPlayer) return navigate(paperSoccerPlayerPath(data.paperSoccerPlayer));
  if (data.fourInARowPlayer) {
    return navigate(`${fourPath}/players/${encodeURIComponent(data.fourInARowPlayer)}`);
  }
  if (data.racetrackPlayer)
    return navigate(`${racetrackPath}/players/${encodeURIComponent(data.racetrackPlayer)}`);
  if (data.rabbitGameColor) {
    const game = rabbitRaceStore.active;
    const index = Number(data.i);
    if (
      syncPlayerColor({
        store,
        gameStore: rabbitRaceStore,
        draft: rabbitRaceDraft,
        game,
        index,
        color: data.rabbitGameColor,
      })
    ) {
      save();
      showRabbitRace(
        game,
        `.color-trigger[data-action="rabbit-race-toggle-color"][data-i="${index}"]`,
      );
    }
    return;
  }
  if (data.raceColor) {
    const game = racetrackStore.active;
    const index = +data.i;
    if (
      syncPlayerColor({
        store,
        gameStore: racetrackStore,
        draft: racetrackDraft,
        game,
        index,
        color: data.raceColor,
      })
    ) {
      openRacetrackColorSelectors.delete(index);
      save();
      showRacetrackGame(game);
      app.querySelector(`[data-action="race-toggle-color"][data-i="${index}"]`)?.focus();
    }
    return;
  }
  if (data.soccerColor) {
    const game = paperSoccerStore.active;
    const index = +data.i;
    if (
      syncPlayerColor({
        store,
        gameStore: paperSoccerStore,
        draft: paperSoccerDraft,
        game,
        index,
        color: data.soccerColor,
      })
    ) {
      openPaperSoccerColorSelectors.delete(index);
      save();
      showPaperSoccerGame(game);
      app.querySelector(`[data-action="soccer-toggle-color"][data-i="${index}"]`)?.focus();
    }
    return;
  }
  if (data.gameColor) return changePlayerColor(+data.i, data.gameColor);
  if (data.fourGameColor) return changeFourInARowColor(+data.i, data.fourGameColor);
  if (data.tttGameColor) return changeTicTacToePlayerColor(+data.i, data.tttGameColor);
  if (data.hexGameColor) return changeHexPlayerColor(+data.i, data.hexGameColor);
  if (data.sproutsGameColor) return changeSproutsPlayerColor(+data.i, data.sproutsGameColor);
  if (data.color) {
    const context = setupContext();
    if (!context?.fields.color) return;
    context.draft[context.index].color = data.color;
    const registered = matchingPlayer(store.players, context.draft, context.index);
    if (registered) registered.color = data.color;
    saveDraft(context);
    renderRoute();
    return;
  }
  if (data.size) return startGame(+data.size);
  if (data.hexSize) return startHexGame(+data.hexSize);
  if (data.sproutsSpots) return startSproutsGame(+data.sproutsSpots);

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
      element.setAttribute('aria-pressed', String(store.settings.ambient));
      element.querySelector('.splash-audio-status').textContent = welcomeSoundStatus(
        store.settings.ambient,
      );
      break;
    case 'new':
      if (dotsStore.active && !confirm(t('game.replaceUnfinished'))) return;
      draft = dotsStore.last.map((player) => ({ ...player }));
      beginPlayerSetup(gameIds.dotsAndBoxes);
      break;
    case 'continue': {
      const context = setupContext();
      if (!context) return;
      const { index, fields, draft } = context;
      if (fields.name) draft[index].name = app.querySelector('#name').value.trim();
      if (fields.color) {
        resolveDraftPlayer(store.players, draft, index);
        if (!index) resolveSecondPlayerColor(store.players, draft);
      }
      saveDraft(context);
      if (index) context.finish();
      else navigate(`${context.path}/player-2`);
      break;
    }
    case 'backsetup':
      navigate(`${setupContext().path}/player-1`);
      break;
    case 'backsize':
      navigate(
        showPlayerSetupFor(gameIds.dotsAndBoxes)
          ? '/games/dots-and-boxes/setup/player-2'
          : '/games/dots-and-boxes',
      );
      break;
    case 'hex-backsize':
      navigate(showPlayerSetupFor(gameIds.hex) ? '/games/hex/setup/player-2' : '/games/hex');
      break;
    case 'sprouts-backspots':
      navigate(
        showPlayerSetupFor(gameIds.sprouts) ? '/games/sprouts/setup/player-2' : '/games/sprouts',
      );
      break;
    case 'open-game-options': {
      rabbitDieAnimation?.finish();
      if (fourDrop) {
        fourDrop.settle();
        app.querySelector('.four-game [data-action="open-game-options"]')?.focus();
      }
      const dialog = document.querySelector('#game-options');
      if (!dialog || dialog.open) break;
      if (dialog.dataset.optionsGame === gameIds.battleship) {
        battleshipBattle.cancelInteractions();
        const placement = app.querySelector('.battleship-placement:not([data-fleet-concealed])');
        if (placement) {
          battleshipPlacementInput.clear();
          placement.outerHTML = renderBattleshipPlacement(battleship.view(), { concealed: true });
        }
      }
      if (dialog.dataset.optionsGame === gameIds.hangman) setHangmanWordRevealed(false);
      const rabbitGame =
        dialog.dataset.optionsGame === gameIds.rabbitRace && dialog.dataset.optionsMenu !== 'true'
          ? rabbitRaceStore.active
          : null;
      if (rabbitGame) clearTimeout(rabbitHandoverTimer);
      restartApprovals.clear();
      resetGameOptions(dialog);
      dialog.addEventListener(
        'close',
        () => {
          if (dialog.open) return;
          restartApprovals.clear();
          if (rabbitGame === rabbitRaceStore.active && rabbitGame && dialog.isConnected) {
            scheduleRabbitHandover(rabbitGame);
          }
          syncHangmanAudio();
          if (dialog.isConnected && app.querySelector('[data-fleet-concealed]')) {
            app.querySelector('[data-battleship="reveal"]').focus();
          }
        },
        { once: true },
      );
      dialog.showModal();
      syncHangmanAudio();
      break;
    }
    case 'request-restart': {
      const dialog = element.closest('#game-options[open][data-options-menu="false"]');
      if (!dialog) break;
      const [, hasProgress] = restartDetails(dialog.dataset.optionsGame);
      if (hasProgress) showRestartConfirmation(dialog);
      else restartMatch(dialog.dataset.optionsGame);
      break;
    }
    case 'toggle-color': {
      const index = +data.i;
      if (openColorSelectors.has(index)) openColorSelectors.delete(index);
      else openColorSelectors.add(index);
      show(renderGame(game, store.settings, '', 0, openColorSelectors));
      document.querySelector(`[data-action="toggle-color"][data-i="${index}"]`)?.focus();
      break;
    }
    case 'rabbit-race-toggle-color': {
      const game = rabbitRaceStore.active;
      const index = Number(data.i);
      if (!game || game.done || replayState) break;
      const open = app.querySelector(`#rabbit-color-selector-${index}`);
      showRabbitRace(
        game,
        `.color-trigger[data-action="rabbit-race-toggle-color"][data-i="${index}"]`,
        { colorSide: open ? undefined : index },
      );
      break;
    }
    case 'toggle-four-in-a-row-color': {
      const game = fourStore.active;
      if (!game || fourDrop || game.turn !== +data.i) break;
      showFourInARowInk(game, !app.querySelector('#four-color-selector'));
      break;
    }
    case 'toggle-tic-tac-toe-color': {
      const index = +data.i;
      if (openTicTacToeColorSelectors.has(index)) openTicTacToeColorSelectors.delete(index);
      else openTicTacToeColorSelectors.add(index);
      show(
        renderTicTacToeGame(
          ticTacToeGame,
          ticTacToeStore.session,
          false,
          openTicTacToeColorSelectors,
          null,
          store.settings,
        ),
      );
      document
        .querySelector(`[data-action="toggle-tic-tac-toe-color"][data-i="${index}"]`)
        ?.focus();
      break;
    }
    case 'toggle-hex-color': {
      const index = +data.i;
      if (openHexColorSelectors.has(index)) openHexColorSelectors.delete(index);
      else openHexColorSelectors.add(index);
      show(renderHexGame(hexGame, store.settings, false, openHexColorSelectors));
      document.querySelector(`[data-action="toggle-hex-color"][data-i="${index}"]`)?.focus();
      break;
    }
    case 'race-toggle-color': {
      const index = +data.i;
      if (openRacetrackColorSelectors.has(index)) openRacetrackColorSelectors.delete(index);
      else openRacetrackColorSelectors.add(index);
      showRacetrackGame(racetrackStore.active);
      app.querySelector(`[data-action="race-toggle-color"][data-i="${index}"]`)?.focus();
      break;
    }
    case 'soccer-toggle-color': {
      const index = +data.i;
      if (openPaperSoccerColorSelectors.has(index)) openPaperSoccerColorSelectors.delete(index);
      else openPaperSoccerColorSelectors.add(index);
      showPaperSoccerGame(paperSoccerStore.active);
      app.querySelector(`[data-action="soccer-toggle-color"][data-i="${index}"]`)?.focus();
      break;
    }
    case 'toggle-sprouts-color': {
      const index = +data.i;
      if (openSproutsColorSelectors.has(index)) openSproutsColorSelectors.delete(index);
      else openSproutsColorSelectors.add(index);
      show(
        renderSproutsGame(
          sproutsGame,
          store.settings,
          openSproutsColorSelectors,
          false,
          sproutsSelectedSpot,
        ),
      );
      document.querySelector(`[data-action="toggle-sprouts-color"][data-i="${index}"]`)?.focus();
      break;
    }
    case 'close-game-options':
    case 'cancel-restart':
      document.querySelector('#game-options').close();
      break;
    case 'battleship-option': {
      const dialog = element.closest(
        'dialog[data-options-game="battleship"][data-options-menu="true"]',
      );
      if (!dialog?.open) break;
      const option = data.battleshipOption;
      const options = battleshipStore.options;
      if (option !== 'salvo' && option !== 'peek') break;
      options[option] = !options[option];
      save();
      const scrollTop = dialog.querySelector('.game-options-scroll').scrollTop;
      resetGameOptions(dialog);
      dialog.querySelector('.game-options-scroll').scrollTop = scrollTop;
      dialog.querySelector(`[data-battleship-option="${option}"]`).focus({ preventScroll: true });
      break;
    }
    case 'confirm-restart': {
      const dialog = element.closest('#game-options[open]');
      if (!dialog) break;
      restartApprovals.add(+data.i);
      if (restartApprovals.size < 2) showRestartConfirmation(dialog);
      else restartMatch(dialog.dataset.optionsGame);
      break;
    }
    case 'replay-open':
      startReplay(+data.i);
      break;
    case 'replay-start':
      stepReplay(0, 'replay-start');
      break;
    case 'replay-previous':
      stepReplay(replayState.moveIndex - 1, 'replay-previous');
      break;
    case 'replay-toggle':
      if (!replayState || replayState.moveIndex >= replayState.source.moves.length) break;
      replayState.playing = !replayState.playing;
      if (!replayState.playing) replayState.previewing = false;
      renderReplay('replay-toggle');
      scheduleReplay();
      break;
    case 'replay-next':
      if (!replayState) break;
      if (replayState.kind === 'battleship' && !replayState.previewing) {
        replayState.playing = false;
        previewBattleshipShot('replay-next');
      } else {
        stepReplay(replayState.moveIndex + 1, 'replay-next');
      }
      break;
    case 'replay-speed': {
      if (!replayState) break;
      const speedIndex = replaySpeeds.indexOf(replayState.speed);
      replayState.speed = replaySpeeds[(speedIndex + 1) % replaySpeeds.length];
      renderReplay('replay-speed');
      scheduleReplay();
      break;
    }
    case 'replay-results':
      returnToReplayResults();
      break;
    case 'view-final-board':
      void closeResultDialog(document.querySelector('#game-result')).then((closed) => {
        if (!closed) return;
        (resultReturnFocus?.isConnected
          ? resultReturnFocus
          : document.querySelector(`[data-action="show-result"][data-i="${resultFocusSide}"]`)
        )?.focus();
        playHexWinningTrace();
        playFourWinningLine();
      });
      break;
    case 'show-result': {
      const dialog = document.querySelector('#game-result');
      resultActionPending = false;
      resultFocusSide = +data.i;
      resultReturnFocus = element;
      dialog.querySelectorAll('[data-result-action]').forEach((button) => {
        button.disabled = false;
      });
      openResultDialog(
        dialog,
        dialog.querySelector(`[data-action="view-final-board"][data-i="${resultFocusSide}"]`),
      );
      break;
    }
    case 'menu':
    case 'pause':
      if (routeFromHash(location.hash).name === 'hex-game') navigate('/games/hex');
      else if (routeFromHash(location.hash).name === 'sprouts-game') navigate('/games/sprouts');
      else navigate('/games/dots-and-boxes');
      break;
    case 'catalog':
      navigate('/games');
      break;
    case 'switch-game':
    case 'open-game': {
      const target = gameById(data.game);
      if (target?.status !== 'available') break;
      if (data.action === 'switch-game') {
        const dialog = element.closest('#game-options');
        if (!dialog?.open || dialog.dataset.optionsGame === target.id) break;
        openTicTacToeColorSelectors.clear();
        openHexColorSelectors.clear();
        openSproutsColorSelectors.clear();
        save();
      }
      navigate(target.entryPath);
      break;
    }
    case 'four-in-a-row-new':
      if (fourStore.active && !confirm(t('game.replaceUnfinished'))) return;
      fourDraft = fourStore.last.map((player) => ({ ...player }));
      beginPlayerSetup(gameIds.fourInARow);
      break;
    case 'four-in-a-row-resume':
      navigate(`${fourPath}/play`);
      break;
    case 'four-in-a-row-rematch': {
      const previous = fourStore.completed;
      if (previous) beginFourInARowRound(previous.players, 1 - previous.first);
      break;
    }
    case 'four-in-a-row-menu':
      navigate(fourPath);
      break;
    case 'four-in-a-row-players':
      navigate(`${fourPath}/players`);
      break;
    case 'four-in-a-row-rules':
      navigate(`${fourPath}/how-to-play`);
      break;
    case 'racetrack-new':
      racetrackDraft = racetrackStore.last.map((player) => ({ ...player }));
      beginPlayerSetup(gameIds.racetrack);
      break;
    case 'racetrack-resume':
      if (racetrackStore.active) navigate(`${racetrackPath}/play`);
      break;
    case 'racetrack-rematch': {
      const previous = racetrackStore.completed;
      if (previous) {
        const first = 1 - previous.first;
        beginRacetrackRound(previous.players, first, trackForStarter(previous.track, first));
      }
      break;
    }
    case 'racetrack-new-track':
      void startRacetrackNewTrack(element);
      break;
    case 'racetrack-menu':
      navigate(racetrackPath);
      break;
    case 'racetrack-players':
      navigate(`${racetrackPath}/players`);
      break;
    case 'racetrack-rules':
      navigate(`${racetrackPath}/how-to-play`);
      break;
    case 'rabbit-race-menu':
      navigate(rabbitRacePath);
      break;
    case 'rabbit-race-new':
      rabbitRaceDraft = createPlayerDraft(
        rabbitRaceStore.last,
        gameById(gameIds.rabbitRace).playerSetup,
      );
      beginPlayerSetup(gameIds.rabbitRace);
      break;
    case 'rabbit-race-players':
      navigate(rabbitRacePath + '/players');
      break;
    case 'rabbit-race-rules':
      navigate(rabbitRacePath + '/how-to-play');
      break;
    case 'rabbit-race-toggle-bushes': {
      const { options } = store.games.rabbitRace;
      options.drawBushes = !options.drawBushes;
      save();
      element.setAttribute('aria-pressed', String(options.drawBushes));
      element.textContent = renderOptionStateLabel('rabbit.drawBushes', options.drawBushes);
      break;
    }
    case 'rabbit-race-resume':
      navigate(rabbitRacePath + '/play');
      break;
    case 'rabbit-race-rematch': {
      const previous = store.games.rabbitRace.completed;
      if (previous) startRabbitRace(previous);
      break;
    }
    case 'rabbit-race-roll':
      startRabbitRoll();
      break;
    case 'rabbit-race-reveal-roll':
      rabbitDieAnimation?.finish();
      break;
    case 'rabbit-race-choose-move':
    case 'rabbit-race-choose-bush':
      updateRabbitRace(
        (game) =>
          chooseRabbitAction(game, data.action === 'rabbit-race-choose-move' ? 'move' : 'bush'),
        '[data-rabbit-board]',
      );
      break;
    case 'rabbit-race-confirm-bush':
      updateRabbitRace(confirmRabbitBush, '[data-rabbit-board]');
      break;
    case 'rabbit-race-back-bush':
      updateRabbitRace(backRabbitChoice, '[data-action="rabbit-race-choose-bush"]');
      break;
    case 'paper-soccer-new':
      paperSoccerDraft = paperSoccerStore.last.map((player) => ({ ...player }));
      beginPlayerSetup(gameIds.paperSoccer);
      break;
    case 'paper-soccer-resume':
      if (paperSoccerStore.active) navigate(`${paperSoccerPath}/play`);
      break;
    case 'paper-soccer-rematch': {
      const previous = paperSoccerStore.completed;
      if (previous) beginPaperSoccerRound(previous.players, 1 - previous.first);
      break;
    }
    case 'paper-soccer-menu':
      navigate(paperSoccerPath);
      break;
    case 'paper-soccer-players':
      navigate(`${paperSoccerPath}/players`);
      break;
    case 'paper-soccer-rules':
      navigate(`${paperSoccerPath}/how-to-play`);
      break;
    case 'battleship-menu':
      battleshipBattle.leave();
      navigate('/games/battleship');
      break;
    case 'battleship-resume':
      if (battleship.inProgress) navigate('/games/battleship/play');
      break;
    case 'battleship-players':
      navigate('/games/battleship/players');
      break;
    case 'battleship-rules':
      navigate('/games/battleship/how-to-play');
      break;
    case 'battleship-new':
      battleshipDraft = createPlayerDraft(
        battleshipStore.last ?? defaultBattleshipPlayers,
        gameById(gameIds.battleship).playerSetup,
      );
      beginPlayerSetup(gameIds.battleship);
      break;
    case 'battleship-rematch':
      if (battleship.inProgress && !confirm(t('game.replaceUnfinished'))) return;
      battleshipBattle.leave();
      battleship.start();
      navigate('/games/battleship/play');
      break;
    case 'battleship-placement': {
      const action = data.battleship;
      if (action === 'reveal') {
        showBattleshipPlacement();
        app.querySelector('#battleship-heading').focus();
        break;
      }
      battleship.place(action, data.value);
      const view = battleship.view();
      if (!view) break;
      if (view.stage === 'battle') {
        battleshipBattle.render(view);
        if (event.detail === 0) app.querySelector('[data-fire-cell]')?.focus();
        break;
      }
      showBattleshipPlacement(view);
      if (action === 'ready' || action === 'pass') {
        app.querySelector('#battleship-heading').focus();
      } else if (action === 'edit') {
        app.querySelector('[data-placement-ship]')?.focus({ preventScroll: true });
      } else {
        const controls = app.querySelectorAll('[data-battleship]');
        Array.from(controls)
          .find(
            (control) =>
              control.dataset.battleship === action && control.dataset.value === data.value,
          )
          ?.focus({ preventScroll: true });
      }
      break;
    }
    case 'hangman-new':
      if (hangmanStore.active && !confirm(t('game.replaceUnfinished'))) return;
      hangmanStore.proposer ??= 0;
      hangmanDraft = createPlayerDraft(hangmanStore.last, gameById(gameIds.hangman).playerSetup);
      beginPlayerSetup(gameIds.hangman);
      break;
    case 'hangman-resume':
      hangmanGame = hydrateHangmanGame(hangmanStore.active);
      navigate(hangmanGame?.word ? '/games/hangman/play' : '/games/hangman/enter');
      break;
    case 'hangman-rematch':
      if (hangmanGame) registerHangmanGamePlayers(hangmanGame);
      if (hangmanStore.proposer === (hangmanGame?.proposer ?? 0)) {
        hangmanStore.proposer = 1 - hangmanStore.proposer;
      }
      delete hangmanStore.completed;
      hangmanGame = null;
      save();
      navigate('/games/hangman/enter');
      break;
    case 'hangman-players':
      navigate('/games/hangman/players');
      break;
    case 'hangman-menu':
      navigate('/games/hangman');
      break;
    case 'hangman-rules':
      navigate('/games/hangman/how-to-play');
      break;
    case 'resume':
      game = hydrateGame(dotsStore.active);
      navigate('/games/dots-and-boxes/play');
      break;
    case 'rematch': {
      clearFinishTimer();
      const previous = game ?? hydrateGame(dotsStore.completed);
      game = new Game(previous.n, previous.players);
      game.turn = game.first = 1 - previous.first;
      delete dotsStore.completed;
      persistGame();
      navigate('/games/dots-and-boxes/play');
      break;
    }
    case 'tic-tac-toe-new':
      if (ticTacToeStore.active && !confirm(t('game.replaceUnfinished'))) return;
      ticTacToeDraft = ticTacToeStore.last.map((player) => ({ ...player }));
      openTicTacToeColorSelectors.clear();
      beginPlayerSetup(gameIds.ticTacToe);
      break;
    case 'tic-tac-toe-resume':
      openTicTacToeColorSelectors.clear();
      ticTacToeGame = hydrateTicTacToeGame(ticTacToeStore.active);
      navigate('/games/tic-tac-toe/play');
      break;
    case 'tic-tac-toe-rematch': {
      clearFinishTimer();
      const previous = ticTacToeGame ?? hydrateTicTacToeGame(ticTacToeStore.completed);
      ticTacToeGame = new TicTacToeGame(previous.players);
      ticTacToeGame.xPlayer = 1 - previous.xPlayer;
      ticTacToeGame.turn = ticTacToeGame.xPlayer;
      openTicTacToeColorSelectors.clear();
      delete ticTacToeStore.completed;
      ticTacToeStore.active = ticTacToeGame;
      save();
      navigate('/games/tic-tac-toe/play');
      break;
    }
    case 'tic-tac-toe-menu':
      openTicTacToeColorSelectors.clear();
      navigate('/games/tic-tac-toe');
      break;
    case 'tic-tac-toe-players':
      navigate('/games/tic-tac-toe/players');
      break;
    case 'tic-tac-toe-rules':
      navigate('/games/tic-tac-toe/how-to-play');
      break;
    case 'hex-new':
      if (hexStore.active && !confirm(t('game.replaceUnfinished'))) return;
      hexDraft = hexStore.last.map((player) => ({ ...player }));
      openHexColorSelectors.clear();
      beginPlayerSetup(gameIds.hex);
      break;
    case 'hex-resume':
      openHexColorSelectors.clear();
      hexGame = hydrateHexGame(hexStore.active);
      navigate('/games/hex/play');
      break;
    case 'hex-rematch': {
      clearFinishTimer();
      const previous = hexGame ?? hydrateHexGame(hexStore.completed);
      hexGame = new HexGame(previous.size, previous.players);
      hexGame.first = 1 - previous.first;
      hexGame.turn = hexGame.first;
      delete hexStore.completed;
      hexStore.active = hexGame;
      save();
      navigate('/games/hex/play');
      break;
    }
    case 'hex-menu':
      openHexColorSelectors.clear();
      navigate('/games/hex');
      break;
    case 'hex-players':
      navigate('/games/hex/players');
      break;
    case 'hex-rules':
      navigate('/games/hex/how-to-play');
      break;
    case 'sprouts-new':
      if (sproutsStore.active && !confirm(t('game.replaceUnfinished'))) return;
      sproutsDraft = sproutsStore.last.map((player) => ({ ...player }));
      openSproutsColorSelectors.clear();
      beginPlayerSetup(gameIds.sprouts);
      break;
    case 'sprouts-resume':
      openSproutsColorSelectors.clear();
      sproutsSelectedSpot = null;
      sproutsFeedbackKey = null;
      sproutsGame = hydrateSproutsGame(sproutsStore.active);
      navigate('/games/sprouts/play');
      break;
    case 'sprouts-rematch': {
      clearFinishTimer();
      const previous = sproutsGame ?? hydrateSproutsGame(sproutsStore.completed);
      sproutsGame = new SproutsGame(previous.spotCount, previous.players);
      sproutsGame.first = 1 - previous.first;
      sproutsGame.turn = sproutsGame.first;
      sproutsSelectedSpot = null;
      sproutsFeedbackKey = null;
      openSproutsColorSelectors.clear();
      delete sproutsStore.completed;
      sproutsStore.active = sproutsGame;
      save();
      navigate('/games/sprouts/play');
      break;
    }
    case 'sprouts-menu':
      openSproutsColorSelectors.clear();
      navigate('/games/sprouts');
      break;
    case 'sprouts-players':
      navigate('/games/sprouts/players');
      break;
    case 'sprouts-rules':
      navigate('/games/sprouts/how-to-play');
      break;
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
    case 'toggle-game-sound': {
      const key = data.soundSetting;
      const enabled = !store.settings[key];
      store.settings[key] = enabled;
      save();
      element.textContent = renderOptionStateLabel(data.soundLabelKey, enabled);
      element.setAttribute('aria-pressed', enabled);
      if (key === 'ambient') audio.ambience();
      if (key === 'hangmanEffects') syncHangmanAudio();
      break;
    }
    case 'toggle-paper': {
      const choices = app.querySelector('#settings-paper-choices');
      choices.hidden = !choices.hidden;
      element.setAttribute('aria-expanded', String(!choices.hidden));
      break;
    }
    case 'export':
      exportData();
      break;
    case 'import':
      app.querySelector('#import-status').textContent = '';
      app.querySelector('#import-file').click();
      break;
  }
});

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    rabbitDieAnimation?.finish();
    rabbitBushStrokes?.reduceMotion();
    fourDrop?.settle();
    fourWinningStroke?.finish();
    dotsStroke?.finish();
    ticTacToeStrokes?.reduceMotion();
    hangmanStrokes?.reduceMotion();
  }
  if (reducedMotion.matches && replayState?.playing) {
    clearTimeout(replayTimer);
    replayState.previewing = false;
    replayState.playing = false;
    renderReplay();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearBoardStrokeEffects();
  syncHangmanAudio();
  if (document.visibilityState !== 'visible' && (replayState?.playing || replayState?.previewing)) {
    clearTimeout(replayTimer);
    replayState.previewing = false;
    replayState.playing = false;
    renderReplay();
    renderReplay();
  }
});
window.addEventListener('languagechange', () => {
  if (store.settings.language !== 'auto') return;
  applyLanguage();
  if (replayState) renderReplay();
  else renderRoute();
});
window.addEventListener('hashchange', () => {
  clearReplay();
  renderRoute();
});
window.addEventListener('pagehide', audio.stopHangmanCue);
window.addEventListener('pagehide', clearBoardStrokeEffects);
window.addEventListener('pagehide', () => racetrackGeneration?.abort());
window.addEventListener('pagehide', () => {
  unmountMenuIcon?.();
  unmountMenuIcon = undefined;
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) unmountMenuIcon = currentMenuIcon?.(app, reducedMotion, true);
  syncHangmanAudio();
});
bindRabbitMoves(app, () => (replayState ? null : rabbitRaceStore.active), {
  move(point, keyboard) {
    updateRabbitRace(
      (game) => moveRabbit(game, point),
      keyboard ? '[data-rabbit-board]' : undefined,
    );
  },
  selectBush(point, keyboard) {
    updateRabbitRace(
      (game) => previewRabbitBush(game, point),
      keyboard
        ? (game) =>
            game.preview === null
              ? '[data-rabbit-board]'
              : '[data-action="rabbit-race-confirm-bush"]'
        : undefined,
    );
  },
});
applyLanguage();
applyTheme();
document.documentElement.dataset.paper = store.settings.paper;
if (!location.hash) redirect('/welcome');
else renderRoute();

if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(console.warn);
}
