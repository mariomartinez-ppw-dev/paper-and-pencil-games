import { applyAction, createGame } from './Game.js';
import { LocalHuman } from './controllers.js';
import { isCell, randomFleet } from './fleet.js';
import { cellPosition, previewDraftShip } from './placement.js';
import { publicView, viewFor } from './views.js';

export function createBattleshipSession(
  savedGame,
  save,
  { random = Math.random, savedDraft, savedPlayers } = {},
) {
  let game = savedGame;
  let matchPlayers = savedPlayers;
  let draft = savedDraft ? { ...savedDraft, editing: false, selected: null, preview: null } : null;
  let passed = false;
  const humans = [new LocalHuman(), new LocalHuman()];

  function submit(player, command) {
    let result = null;
    const human = humans[player];
    human.update(viewFor(game, player), (action) => {
      if (action.player !== player) return false;
      result = applyAction(game, action);
      if (!result) return false;
      game = result.state;
      save(game, null, matchPlayers);
      return true;
    });
    command(human);
    return result;
  }

  function saveDraft() {
    save(game, { player: draft.player, fleet: draft.fleet, changed: draft.changed }, matchPlayers);
  }

  function resetDraft(player, size, changed = false) {
    draft = {
      player,
      fleet: randomFleet(size, random),
      changed,
      editing: draft?.editing ?? false,
      selected: null,
      preview: null,
    };
    saveDraft();
  }

  function preview(position) {
    return draft?.editing && draft.selected
      ? previewDraftShip(game.options.size, draft.fleet, draft.selected, position)
      : null;
  }

  function commitPreview(position) {
    const candidate = preview(position);
    if (!candidate) return;
    draft.preview = candidate.valid ? null : candidate;
    if (candidate.valid) {
      draft.fleet = draft.fleet.map((ship) => (ship.id === draft.selected ? candidate.ship : ship));
      draft.changed = true;
      saveDraft();
    }
  }

  function selectShip(id) {
    if (!draft.editing || !draft.fleet.some((ship) => ship.id === id)) return;
    draft.selected = id;
    draft.preview = null;
  }

  function view() {
    if (!game) return null;
    const players = matchPlayers ? { players: matchPlayers } : {};
    const shared = publicView(game);
    if (shared.phase !== 'placement') return { stage: 'battle', ...shared, ...players };
    const player = shared.boards[0].ready ? 1 : 0;
    if (player === 1 && !passed) return { stage: 'pass' };
    const { size } = shared.options;
    if (draft?.player !== player) resetDraft(player, size);
    return { stage: 'fleet', player, size, ...draft, ...players };
  }

  return {
    get hasGame() {
      return game !== null;
    },
    get inProgress() {
      return game !== null && game.phase !== 'finished';
    },
    get hasPlacementProgress() {
      return Boolean(game?.boards.some(({ fleet }) => fleet) || (draft && draft.changed !== false));
    },
    start(options = game?.options, players = matchPlayers) {
      game = createGame(options);
      matchPlayers = players;
      draft = null;
      passed = false;
      save(game, null, matchPlayers);
    },
    leave() {
      passed = false;
    },
    view,
    preview,
    peek(player) {
      if ((player !== 0 && player !== 1) || game?.phase !== 'battle' || !game.options.peek) {
        return null;
      }
      return viewFor(game, player).ownBoard;
    },
    fire(player, cell) {
      if (game?.phase !== 'battle' || player !== game.turn) return null;
      return submit(player, (human) => human.fire(cell))?.shot ?? null;
    },
    place(action, value) {
      const current = view();
      if (action === 'pass' && current?.stage === 'pass') {
        passed = true;
        return;
      }
      if (current?.stage !== 'fleet') return;
      const { player, size } = current;
      switch (action) {
        case 'random':
          resetDraft(player, size, true);
          break;
        case 'edit':
          draft.editing = true;
          break;
        case 'ship':
          selectShip(value);
          break;
        case 'cell': {
          const cell = Number(value);
          if (!draft.editing || !isCell(size, cell)) break;
          const ship = draft.fleet.find(({ cells }) => cells.includes(cell));
          if (ship?.id === draft.selected) commitPreview({ rotateAround: cell });
          else if (ship) selectShip(ship.id);
          else commitPreview(cellPosition(size, cell));
          break;
        }
        case 'move':
          commitPreview(value);
          break;
        case 'rotate':
          commitPreview({ rotate: true });
          break;
        case 'ready':
          if (!draft.preview && submit(player, (human) => human.placeFleet(draft.fleet)))
            draft = null;
          break;
      }
    },
  };
}
