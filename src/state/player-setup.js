import { palette } from '../constants.js';
import { matchingPlayer } from './player-colors.js';

export function createPlayerDraft(players, { color }) {
  return players.map((player, index) => ({
    ...player,
    ...(color && !player.color ? { color: palette[index ? 11 : 7] } : {}),
  }));
}

export function registerPlayer(profiles, draft, index, { color, retainColor = false }) {
  const player = draft[index];
  const name = player.name.trim();
  const autoPlayer = name ? null : index + 1;
  let profile = matchingPlayer(profiles, draft, index);
  if (!profile) {
    profile = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      name,
      ...(autoPlayer ? { autoPlayer } : {}),
    };
    profiles.push(profile);
  }
  if (color && !profile.color) profile.color = player.color;

  const ink =
    color || retainColor
      ? player.color
      : ((player.id === profile.id ? player.color : undefined) ?? profile.color);
  return {
    id: profile.id,
    name: profile.name,
    ...(profile.autoPlayer ? { autoPlayer: profile.autoPlayer } : {}),
    ...(ink !== undefined ? { color: ink } : {}),
  };
}

export function registerPlayers(profiles, players, options) {
  const draft = createPlayerDraft(players, options);
  for (let index = 0; index < draft.length; index++) {
    draft[index] = registerPlayer(profiles, draft, index, options);
  }
  return draft;
}
