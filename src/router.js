const staticRoutes = new Map([
  ['/welcome', 'welcome'],
  ['/menu', 'menu'],
  ['/setup/player-1', 'setup-player-1'],
  ['/setup/player-2', 'setup-player-2'],
  ['/setup/board', 'setup-board'],
  ['/game', 'game'],
  ['/game-over', 'game-over'],
  ['/players', 'players'],
  ['/settings', 'settings'],
  ['/rules', 'rules'],
  ['/credits', 'credits'],
]);

export function routeFromHash(hash) {
  const path = hash.replace(/^#/, '').split('?')[0] || '/welcome';
  const playerMatch = path.match(/^\/players\/([^/]+)$/);

  if (playerMatch) {
    try {
      return { name: 'player-details', path, playerId: decodeURIComponent(playerMatch[1]) };
    } catch {
      return { name: 'not-found', path };
    }
  }

  return { name: staticRoutes.get(path) ?? 'not-found', path };
}

export function playerPath(id) {
  return `/players/${encodeURIComponent(id)}`;
}

export function navigate(path, { replace = false } = {}) {
  const nextHash = `#${path}`;
  if (location.hash === nextHash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else if (replace) {
    location.replace(nextHash);
  } else {
    location.hash = nextHash;
  }
}
