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
        svg += `<g><rect x="${x + 4}" y="${y + 4}" width="76" height="76" rx="5" fill="${player.color}" opacity=".85"/><text x="${x + 42}" y="${y + 49}" text-anchor="middle" fill="${contrast(player.color)}" font-size="26" font-style="italic" transform="rotate(${game.boxes[key] ? 180 : 0} ${x + 42} ${y + 42})">${escapeHtml(initials(player))}</text></g>`;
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
        if (taken) {
          svg += `<path d="${path}" stroke="var(--ink)" stroke-width="9" stroke-linecap="round" fill="none" opacity=".7"/>`;
        }
        svg += `<path d="${path}" stroke="${color}" stroke-width="${taken ? 6 : 2.5}" stroke-linecap="round" fill="none"/>`;
        if (!taken) {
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
  return `<svg class="board" viewBox="0 0 ${end + margin} ${end + margin}" aria-label="Game board">${svg}</svg>`;
}

function renderPanel(game, index) {
  const player = game.players[index];
  const status = game.done ? 'Final score' : game.turn === index ? 'Your turn' : 'Waiting';
  return `<div class="player ${index ? 'top' : 'bottom'} ${game.turn === index ? 'active' : ''}"><div><span class="chip" style="background:${player.color}"></span>${escapeHtml(player.name)}<br><small>${status}</small></div><span class="score">${game.scores[index]}</span></div>`;
}

export function renderGame(game, settings, message = '', player = 0) {
  const toast = message
    ? `<div class="toast" style="rotate:${player ? 180 : 0}deg">${message}</div>`
    : '';
  return `<div class="game">${renderPanel(game, 1)}<div class="boardwrap">${renderBoard(game)}${toast}</div>${renderPanel(game, 0)}<div class="tools"><button data-action="pause">Menu</button><button data-action="mute" aria-label="Toggle sound">${settings.sound ? 'Sound on' : 'Sound off'}</button><button data-action="amb">${settings.ambient ? 'Classroom on' : 'Classroom off'}</button></div></div>`;
}

export function renderGameOver(game) {
  const [firstScore, secondScore] = game.scores;
  const winner = firstScore === secondScore ? -1 : firstScore > secondScore ? 0 : 1;
  const result = winner < 0 ? 'A draw!' : `${escapeHtml(game.players[winner].name)} wins!`;
  return `<div class="center"><h2>Game over</h2><p class="result">${result}</p><p>${escapeHtml(game.players[0].name)} ${firstScore} — ${secondScore} ${escapeHtml(game.players[1].name)}</p><button data-action="rematch">Rematch</button><button data-action="menu">Main Menu</button></div>`;
}
