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
  ['/games/sprouts', 'sprouts-menu'],
  ['/games/sprouts/setup/player-1', 'sprouts-setup-player-1'],
  ['/games/sprouts/setup/player-2', 'sprouts-setup-player-2'],
  ['/games/sprouts/setup/spots', 'sprouts-setup-spots'],
  ['/games/sprouts/play', 'sprouts-game'],
  ['/games/sprouts/game-over', 'sprouts-game-over'],
  ['/games/sprouts/players', 'sprouts-players'],
  ['/games/sprouts/how-to-play', 'sprouts-rules'],
  ['/games/hangman', 'hangman-menu'],
  ['/games/hangman/setup/player-1', 'hangman-setup-player-1'],
  ['/games/hangman/setup/player-2', 'hangman-setup-player-2'],
  ['/games/hangman/enter', 'hangman-enter'],
  ['/games/hangman/play', 'hangman-game'],
  ['/games/hangman/game-over', 'hangman-game-over'],
  ['/games/hangman/players', 'hangman-players'],
  ['/games/hangman/how-to-play', 'hangman-rules'],
  ['/games/battleship', 'battleship-menu'],
  ['/games/battleship/setup/player-1', 'battleship-setup-player-1'],
  ['/games/battleship/setup/player-2', 'battleship-setup-player-2'],
  ['/games/battleship/players', 'battleship-players'],
  ['/games/battleship/play', 'battleship-placement'],
  ['/games/battleship/game-over', 'battleship-game-over'],
  ['/games/battleship/how-to-play', 'battleship-rules'],
  ['/games/paper-soccer', 'paper-soccer-menu'],
  ['/games/paper-soccer/setup/player-1', 'paper-soccer-setup-player-1'],
  ['/games/paper-soccer/setup/player-2', 'paper-soccer-setup-player-2'],
  ['/games/paper-soccer/play', 'paper-soccer-game'],
  ['/games/paper-soccer/game-over', 'paper-soccer-game-over'],
  ['/games/paper-soccer/players', 'paper-soccer-players'],
  ['/games/paper-soccer/how-to-play', 'paper-soccer-rules'],
  ['/games/racetrack', 'racetrack-menu'],
  ['/games/racetrack/setup/player-1', 'racetrack-setup-player-1'],
  ['/games/racetrack/setup/player-2', 'racetrack-setup-player-2'],
  ['/games/racetrack/play', 'racetrack-game'],
  ['/games/racetrack/game-over', 'racetrack-game-over'],
  ['/games/racetrack/players', 'racetrack-players'],
  ['/games/racetrack/how-to-play', 'racetrack-rules'],
  ['/games/four-in-a-row', 'four-in-a-row-menu'],
  ['/games/four-in-a-row/setup/player-1', 'four-in-a-row-setup-player-1'],
  ['/games/four-in-a-row/setup/player-2', 'four-in-a-row-setup-player-2'],
  ['/games/four-in-a-row/play', 'four-in-a-row-game'],
  ['/games/four-in-a-row/game-over', 'four-in-a-row-game-over'],
  ['/games/four-in-a-row/players', 'four-in-a-row-players'],
  ['/games/four-in-a-row/how-to-play', 'four-in-a-row-rules'],
  ['/games/rabbit-race', 'rabbit-race-menu'],
  ['/games/rabbit-race/setup/player-1', 'rabbit-race-setup-player-1'],
  ['/games/rabbit-race/setup/player-2', 'rabbit-race-setup-player-2'],
  ['/games/rabbit-race/players', 'rabbit-race-players'],
  ['/games/rabbit-race/how-to-play', 'rabbit-race-rules'],
  ['/games/rabbit-race/play', 'rabbit-race-game'],
  ['/games/rabbit-race/game-over', 'rabbit-race-game-over'],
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
  const sproutsPlayerMatch = path.match(/^\/games\/sprouts\/players\/([^/]+)$/);
  const hangmanPlayerMatch = path.match(/^\/games\/hangman\/players\/([^/]+)$/);

  const rabbitPlayerMatch = path.match(/^\/games\/rabbit-race\/players\/([^/]+)$/);
  if (rabbitPlayerMatch) {
    try {
      return {
        name: 'rabbit-race-player-details',
        path,
        playerId: decodeURIComponent(rabbitPlayerMatch[1]),
      };
    } catch {
      return { name: 'redirect', path, to: '/games/rabbit-race/players' };
    }
  }

  const battleshipPlayerMatch = path.match(/^\/games\/battleship\/players\/([^/]+)$/);

  const fourPlayerMatch = path.match(/^\/games\/four-in-a-row\/players\/([^/]+)$/);
  if (fourPlayerMatch) {
    try {
      return {
        name: 'four-in-a-row-player-details',
        path,
        playerId: decodeURIComponent(fourPlayerMatch[1]),
      };
    } catch {
      return { name: 'not-found', path };
    }
  }

  const racetrackPlayerMatch = path.match(/^\/games\/racetrack\/players\/([^/]+)$/);
  if (racetrackPlayerMatch) {
    try {
      return {
        name: 'racetrack-player-details',
        path,
        playerId: decodeURIComponent(racetrackPlayerMatch[1]),
      };
    } catch {
      return { name: 'not-found', path };
    }
  }

  const paperSoccerPlayerMatch = path.match(/^\/games\/paper-soccer\/players\/([^/]+)$/);

  if (paperSoccerPlayerMatch) {
    try {
      return {
        name: 'paper-soccer-player-details',
        path,
        playerId: decodeURIComponent(paperSoccerPlayerMatch[1]),
      };
    } catch {
      return { name: 'not-found', path };
    }
  }

  if (battleshipPlayerMatch) {
    try {
      return {
        name: 'battleship-player-details',
        path,
        playerId: decodeURIComponent(battleshipPlayerMatch[1]),
      };
    } catch {
      return { name: 'not-found', path };
    }
  }

  if (hangmanPlayerMatch) {
    try {
      return {
        name: 'hangman-player-details',
        path,
        playerId: decodeURIComponent(hangmanPlayerMatch[1]),
      };
    } catch {
      return { name: 'not-found', path };
    }
  }

  if (sproutsPlayerMatch) {
    try {
      return {
        name: 'sprouts-player-details',
        path,
        playerId: decodeURIComponent(sproutsPlayerMatch[1]),
      };
    } catch {
      return { name: 'not-found', path };
    }
  }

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

export function sproutsPlayerPath(id) {
  return `/games/sprouts/players/${encodeURIComponent(id)}`;
}

export function hangmanPlayerPath(id) {
  return `/games/hangman/players/${encodeURIComponent(id)}`;
}

export function battleshipPlayerPath(id) {
  return `/games/battleship/players/${encodeURIComponent(id)}`;
}

export function paperSoccerPlayerPath(id) {
  return `/games/paper-soccer/players/${encodeURIComponent(id)}`;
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
