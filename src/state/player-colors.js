import { palette } from '../constants.js';

function sameColor(first, second) {
  return first?.toLowerCase() === second?.toLowerCase();
}

export function matchingPlayer(players, draft, index) {
  const player = draft[index];
  const name = player.name.trim();
  const autoPlayer = name ? null : index + 1;
  const registered = autoPlayer
    ? players.find((candidate) => candidate.autoPlayer === autoPlayer)
    : players.find((candidate) => candidate.name.toLowerCase() === name.toLowerCase());
  if (registered && index === 1 && registered.id === draft[0].id) return null;
  return registered;
}

function availableColor(opponentColor, previousColor) {
  return (
    palette.find((color) => sameColor(color, previousColor) && !sameColor(color, opponentColor)) ??
    palette.find((color) => !sameColor(color, opponentColor))
  );
}

export function resolveDraftPlayer(players, draft, index) {
  const player = draft[index];
  const previousColor = player.color;
  const registered = matchingPlayer(players, draft, index);

  if (!registered) {
    delete player.id;
    return null;
  }

  player.id = registered.id;
  if (registered.autoPlayer) player.autoPlayer = registered.autoPlayer;
  else delete player.autoPlayer;

  if (!registered.color) {
    return registered;
  }
  if (index === 0 || !sameColor(registered.color, draft[0].color)) {
    player.color = registered.color;
    return registered;
  }

  player.color = availableColor(draft[0].color, previousColor);
  return registered;
}

export function resolveSecondPlayerColor(players, draft) {
  const previousColor = draft[1].color;
  const registered = matchingPlayer(players, draft, 1);
  if (registered?.color && !sameColor(registered.color, draft[0].color)) {
    draft[1].color = registered.color;
    return;
  }
  if (!sameColor(draft[1].color, draft[0].color)) return;
  if (registered && !registered.color) registered.color = previousColor;
  draft[1].color = availableColor(draft[0].color, previousColor);
}
