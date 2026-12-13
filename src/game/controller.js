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

export function ensureRegisteredGamePlayers(game, registeredPlayers, registerPlayer) {
  const players = game.players.map((player) => ({ ...player }));
  for (let index = 0; index < players.length; index += 1) {
    const player = players[index];
    const registered =
      player.id && registeredPlayers.some((candidate) => candidate.id === player.id);
    if (!registered) players[index] = registerPlayer(player, index, players);
  }
  game.players = players;
  return players;
}
