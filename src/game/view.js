import { contrast, escapeHtml } from '../utils.js';

function initials(player) {
  return /^Player [12]$/.test(player.name)
    ? `P${player.name.slice(-1)}`
    : Array.from(player.name).slice(0, 2).join('').toUpperCase();
}

function renderBoard(game) {
  const step = 84;
  const margin = 22;
  const end = margin + (game.n - 1) * step;
  let svg = '';

  for (let row = 0; row < game.n - 1; row++) {
    for (let column = 0; column < game.n - 1; column++) {
      const key = `${row}-${column}`;
      if (key in game.boxes) {
        const player = game.players[game.boxes[key]];
        const x = margin + column * step;
        const y = margin + row * step;
        const fillPath = `M${x - 1} ${y + 1} Q${x + step / 2} ${y - 1} ${x + step + 1} ${y} L${x + step} ${y + step + 1} Q${x + step / 2} ${y + step - 1} ${x - 1} ${y + step} Z`;
        svg += `<g><path d="${fillPath}" fill="${player.color}" opacity=".85"/><text x="${x + 42}" y="${y + 49}" text-anchor="middle" fill="${contrast(player.color)}" font-size="26" font-style="italic" transform="rotate(${game.boxes[key] ? 180 : 0} ${x + 42} ${y + 42})">${escapeHtml(initials(player))}</text></g>`;
      }
    }
  }

  for (const direction of ['h', 'v']) {
    for (let row = 0; row < game.n - (direction === 'v'); row++) {
      for (let column = 0; column < game.n - (direction === 'h'); column++) {
        const x = margin + column * step;
        const y = margin + row * step;
        const x2 = x + (direction === 'h' ? step : 0);
        const y2 = y + (direction === 'v' ? step : 0);
        const key = game.key(direction, row, column);
        const taken = key in game.edges;
        const color = taken ? game.players[game.edges[key]].color : 'var(--edge)';
        const path = `M${x} ${y} Q${(x + x2) / 2 + (direction === 'v' ? 1.5 : 0)} ${(y + y2) / 2 + (direction === 'h' ? -1.5 : 0)} ${x2} ${y2}`;
        svg += `<path d="${path}" stroke="${color}" stroke-width="${taken ? 6 : 1.5}" stroke-linecap="round" stroke-dasharray="${taken ? 'none' : '2 7'}" opacity="${taken ? 1 : 0.38}" fill="none"/>`;
        if (!taken && !game.done) {
          const hitArea =
            direction === 'h' ? `M${x + 16} ${y} H${x2 - 16}` : `M${x} ${y + 16} V${y2 - 16}`;
          svg += `<path class="edgehit" d="${hitArea}" stroke="transparent" stroke-width="40" stroke-linecap="round" fill="none" tabindex="0" role="button" aria-label="${direction === 'h' ? 'Horizontal' : 'Vertical'} line ${row + 1}, ${column + 1}" data-edge="${key}"/>`;
        }
      }
    }
  }

  for (let row = 0; row < game.n; row++) {
    for (let column = 0; column < game.n; column++) {
      const rotation = ((row * 17 + column * 11) % 24) - 12;
      const x = margin + column * step;
      const y = margin + row * step;
      svg += `<path d="M-5.2-1.2C-4.9-4-2.7-5.4.4-5.2 3.5-5 5.2-2.8 5.1.3 5 3.4 2.8 5.2-.4 5.1-3.5 5-5.4 2-5.2-1.2Z" fill="var(--ink)" transform="translate(${x} ${y}) rotate(${rotation})" pointer-events="none"/>`;
    }
  }
  return `<svg class="board" viewBox="0 0 ${end + margin} ${end + margin}" aria-label="${game.done ? 'Final game board' : 'Game board'}">${svg}</svg>`;
}

function renderPanel(game, index) {
  const player = game.players[index];
  const status = game.done ? 'Final score' : game.turn === index ? 'Your turn' : 'Waiting';
  const active = !game.done && game.turn === index ? 'active' : '';
  return `<div class="player ${index ? 'top' : 'bottom'} ${active}"><div><span class="chip" style="background:${player.color}"></span>${escapeHtml(player.name)}<br><small>${status}</small></div><span class="score">${game.scores[index]}</span></div>`;
}

export function renderGameOptions(settings, hasMoves = false) {
  const restart = hasMoves
    ? '<button class="danger-action" data-action="request-restart">Restart match</button>'
    : '';
  return `<div class="game-options-card"><h2 id="game-options-title">Game options</h2><p class="note">The game is paused.</p><div class="game-options-actions"><button data-action="close-game-options" autofocus>Resume game</button><button data-action="mute" aria-pressed="${settings.sound}">Pencil sound: ${settings.sound ? 'On' : 'Off'}</button><button data-action="amb" aria-pressed="${settings.ambient}">Classroom: ${settings.ambient ? 'On' : 'Off'}</button><button data-action="pause">Return to main menu</button>${restart}</div></div>`;
}

function renderRestartPlayer(player, index, approvals) {
  const approved = approvals.has(index);
  return `<button class="restart-player ${index ? 'top' : 'bottom'}" data-action="confirm-restart" data-i="${index}" ${approved ? 'disabled' : ''}><span><span class="chip" style="background:${player.color}"></span>${escapeHtml(player.name)}</span><small>${approved ? 'Restart confirmed' : 'Confirm restart'}</small></button>`;
}

export function renderRestartConfirmation(game, approvals = new Set()) {
  const remaining = 2 - approvals.size;
  const status = remaining === 2 ? 'Both players must confirm.' : 'Waiting for the other player.';
  return `<div class="game-options-card restart-confirmation">${renderRestartPlayer(game.players[1], 1, approvals)}<div class="restart-confirmation-copy"><h2 id="game-options-title">Restart match?</h2><p>All lines and captured boxes will be lost. Players, colors, board size, and the starting player will stay the same.</p><p class="note" role="status" aria-live="polite">${status}</p><button data-action="cancel-restart" autofocus>Keep playing</button></div>${renderRestartPlayer(game.players[0], 0, approvals)}</div>`;
}

export function renderGame(game, settings, message = '', player = 0) {
  const toast = message
    ? `<div class="toast" role="status" aria-live="polite"><div class="toast-message ${player ? 'top' : 'bottom'}">${escapeHtml(message)}</div></div>`
    : '';
  const options = game.done
    ? ''
    : `<div class="tools"><button class="game-options-trigger" data-action="open-game-options" aria-haspopup="dialog" aria-controls="game-options">Game options</button></div><dialog id="game-options" class="game-options" aria-labelledby="game-options-title">${renderGameOptions(settings, Object.keys(game.edges).length > 0)}</dialog>`;
  return `<div class="game">${renderPanel(game, 1)}<div class="boardwrap">${renderBoard(game)}${toast}</div>${renderPanel(game, 0)}${options}</div>`;
}

export function renderGameOver(game) {
  const [firstScore, secondScore] = game.scores;
  const winner = firstScore === secondScore ? -1 : firstScore > secondScore ? 0 : 1;
  const result = winner < 0 ? 'A draw!' : `${escapeHtml(game.players[winner].name)} wins!`;
  const score = `${escapeHtml(game.players[0].name)} ${firstScore} — ${secondScore} ${escapeHtml(game.players[1].name)}`;
  return `<div class="game game-over">${renderPanel(game, 1)}<div class="boardwrap">${renderBoard(game)}</div>${renderPanel(game, 0)}<div class="tools"><button class="result-summary" data-action="show-result" aria-haspopup="dialog" aria-controls="game-result"><strong>${result}</strong><small>Show result</small></button></div><dialog id="game-result" class="game-result" aria-labelledby="game-result-title" aria-describedby="game-result-score"><div class="game-result-card"><p class="note">Game over</p><h2 id="game-result-title" class="result">${result}</h2><p id="game-result-score">${score}</p><div class="game-result-actions"><button data-action="view-final-board" autofocus>View final board</button><button data-action="rematch">Rematch</button><button data-action="menu">Main menu</button></div></div></dialog></div>`;
}
