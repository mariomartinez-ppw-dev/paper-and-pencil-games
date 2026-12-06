export function syncPlayerColor({ store, gameStore, draft, game, index, color }) {
  if (!game || game.done || game.players[1 - index].color.toLowerCase() === color.toLowerCase()) {
    return false;
  }
  game.players[index].color = color;
  const registered = store.players.find((player) => player.id === game.players[index].id);
  if (registered) registered.color = color;
  const saved =
    gameStore.last.find((player) => player.id === game.players[index].id) ?? gameStore.last[index];
  if (saved) saved.color = color;
  const draftPlayer = draft.find((player) => player.id === game.players[index].id) ?? draft[index];
  if (draftPlayer) draftPlayer.color = color;
  return true;
}

export function completeGameStore(gameStore, game, historyEntry) {
  gameStore.history.push(historyEntry);
  gameStore.completed = game;
  gameStore.active = null;
}
