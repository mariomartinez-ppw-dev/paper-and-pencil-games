export const columns = 7;
export const rows = 6;

const directions = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function createGame(first) {
  return {
    first,
    turn: first,
    board: Array(rows * columns).fill(null),
    moves: [],
    winningLine: null,
    winner: null,
    done: false,
  };
}

export function landingRow(game, column) {
  if (game.done || !Number.isInteger(column) || column < 0 || column >= columns) return -1;
  for (let row = rows - 1; row >= 0; row--) {
    if (game.board[row * columns + column] === null) return row;
  }
  return -1;
}

function findLine(board, row, column, player) {
  for (const [dy, dx] of directions) {
    const line = [row * columns + column];
    for (const sign of [-1, 1]) {
      let y = row + dy * sign;
      let x = column + dx * sign;
      while (y >= 0 && y < rows && x >= 0 && x < columns && board[y * columns + x] === player) {
        if (sign < 0) line.unshift(y * columns + x);
        else line.push(y * columns + x);
        y += dy * sign;
        x += dx * sign;
      }
    }
    // Keep four adjacent marks that include the mark that just landed.
    if (line.length >= 4) {
      const start = Math.max(0, line.indexOf(row * columns + column) - 3);
      return line.slice(start, start + 4);
    }
  }
  return null;
}

export function playMove(game, column) {
  const row = landingRow(game, column);
  if (row < 0) return null;
  const board = [...game.board];
  board[row * columns + column] = game.turn;
  const winningLine = findLine(board, row, column, game.turn);
  const moves = [...game.moves, { column }];
  const done = Boolean(winningLine) || moves.length === board.length;
  return {
    ...game,
    board,
    moves,
    winningLine,
    winner: winningLine ? game.turn : null,
    done,
    turn: done ? game.turn : 1 - game.turn,
  };
}

export function restoreGame(value, moveIndex) {
  if (
    ![0, 1].includes(value?.first) ||
    !Array.isArray(value.moves) ||
    value.moves.length > rows * columns
  ) {
    return null;
  }
  let game = createGame(value.first);
  for (const move of value.moves.slice(0, moveIndex ?? value.moves.length)) {
    game = playMove(game, move?.column);
    if (!game) return null;
  }
  return game;
}
