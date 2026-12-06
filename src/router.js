const staticRoutes = new Map([
  ['/welcome', 'welcome'],
  ['/games', 'catalog'],
  ['/games/dots-and-boxes', 'menu'],
  ['/games/dots-and-boxes/setup/player-1', 'setup-player-1'],
  ['/games/dots-and-boxes/setup/player-2', 'setup-player-2'],
  ['/games/dots-and-boxes/setup/board', 'setup-board'],
  ['/games/dots-and-boxes/play', 'game'],
  ['/games/dots-and-boxes/game-over', 'game-over'],
  ['/games/dots-and-boxes/players', 'players'],
  ['/games/tic-tac-toe', 'tic-tac-toe-menu'],
  ['/games/tic-tac-toe/setup/player-1', 'tic-tac-toe-setup-player-1'],
  ['/games/tic-tac-toe/setup/player-2', 'tic-tac-toe-setup-player-2'],
  ['/games/tic-tac-toe/play', 'tic-tac-toe-game'],
  ['/games/tic-tac-toe/game-over', 'tic-tac-toe-game-over'],
  ['/games/tic-tac-toe/players', 'tic-tac-toe-players'],
  ['/games/tic-tac-toe/how-to-play', 'tic-tac-toe-rules'],
  ['/games/hex', 'hex-menu'],
  ['/games/hex/setup/player-1', 'hex-setup-player-1'],
  ['/games/hex/setup/player-2', 'hex-setup-player-2'],
  ['/games/hex/setup/board', 'hex-setup-board'],
  ['/games/hex/play', 'hex-game'],
  ['/games/hex/game-over', 'hex-game-over'],
  ['/games/hex/players', 'hex-players'],
  ['/games/hex/how-to-play', 'hex-rules'],
  ['/settings', 'settings'],
  ['/games/dots-and-boxes/how-to-play', 'rules'],
  ['/credits', 'credits'],
]);

const legacyRoutes = new Map([
  ['/menu', '/games/dots-and-boxes'],
  ['/setup/player-1', '/games/dots-and-boxes/setup/player-1'],
  ['/setup/player-2', '/games/dots-and-boxes/setup/player-2'],
  ['/setup/board', '/games/dots-and-boxes/setup/board'],
  ['/game', '/games/dots-and-boxes/play'],
  ['/game-over', '/games/dots-and-boxes/game-over'],
  ['/players', '/games/dots-and-boxes/players'],
  ['/rules', '/games/dots-and-boxes/how-to-play'],
]);

export function routeFromHash(hash) {
  const path = hash.replace(/^#/, '').split('?')[0] || '/welcome';
  const redirect = legacyRoutes.get(path);
  if (redirect) return { name: 'redirect', path, to: redirect };

  const legacyPlayerMatch = path.match(/^\/players\/([^/]+)$/);
  if (legacyPlayerMatch) {
    return {
      name: 'redirect',
      path,
      to: `/games/dots-and-boxes/players/${legacyPlayerMatch[1]}`,
    };
  }

  const playerMatch = path.match(/^\/games\/dots-and-boxes\/players\/([^/]+)$/);
  const ticTacToePlayerMatch = path.match(/^\/games\/tic-tac-toe\/players\/([^/]+)$/);
  const hexPlayerMatch = path.match(/^\/games\/hex\/players\/([^/]+)$/);

  if (hexPlayerMatch) {
    try {
      return { name: 'hex-player-details', path, playerId: decodeURIComponent(hexPlayerMatch[1]) };
    } catch {
      return { name: 'not-found', path };
    }
  }

  if (ticTacToePlayerMatch) {
    try {
      return {
        name: 'tic-tac-toe-player-details',
        path,
        playerId: decodeURIComponent(ticTacToePlayerMatch[1]),
      };
    } catch {
      return { name: 'not-found', path };
    }
  }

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
  return `/games/dots-and-boxes/players/${encodeURIComponent(id)}`;
}

export function ticTacToePlayerPath(id) {
  return `/games/tic-tac-toe/players/${encodeURIComponent(id)}`;
}

export function hexPlayerPath(id) {
  return `/games/hex/players/${encodeURIComponent(id)}`;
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
