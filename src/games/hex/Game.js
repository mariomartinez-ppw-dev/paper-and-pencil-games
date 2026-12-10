export const hexSizes = [7, 9];

const directions = [
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
];

export default class HexGame {
  constructor(size, players, random = Math.random) {
    if (!hexSizes.includes(size)) throw new RangeError('Unsupported Hex board size');
    this.size = size;
    this.players = players;
    this.date = new Date().toISOString();
    this.first = random() < 0.5 ? 0 : 1;
    this.turn = this.first;
    this.board = Array(size * size).fill(null);
    this.moves = [];
    this.sides = ['horizontal', 'vertical'];
    this.swap = { available: false, decided: false, decision: null };
    this.firstMove = null;
    this.lastMove = null;
    this.winner = null;
    this.winningPath = [];
    this.done = false;
  }

  neighbors(cell) {
    const row = Math.floor(cell / this.size);
    const column = cell % this.size;
    return directions
      .map(([rowOffset, columnOffset]) => [row + rowOffset, column + columnOffset])
      .filter(
        ([nextRow, nextColumn]) =>
          nextRow >= 0 && nextRow < this.size && nextColumn >= 0 && nextColumn < this.size,
      )
      .map(([nextRow, nextColumn]) => nextRow * this.size + nextColumn);
  }

  findWinningPath(player) {
    const horizontal = this.sides[player] === 'horizontal';
    const starts = this.board
      .map((owner, cell) => ({ owner, cell }))
      .filter(({ owner, cell }) => {
        if (owner !== player) return false;
        return horizontal ? cell % this.size === 0 : Math.floor(cell / this.size) === 0;
      })
      .map(({ cell }) => cell);
    const queue = starts.slice();
    const parents = new Map(starts.map((cell) => [cell, null]));

    while (queue.length) {
      const cell = queue.shift();
      const row = Math.floor(cell / this.size);
      const column = cell % this.size;
      if ((horizontal && column === this.size - 1) || (!horizontal && row === this.size - 1)) {
        const path = [];
        for (let current = cell; current !== null; current = parents.get(current)) {
          path.push(current);
        }
        return path.reverse();
      }
      for (const neighbor of this.neighbors(cell)) {
        if (this.board[neighbor] === player && !parents.has(neighbor)) {
          parents.set(neighbor, cell);
          queue.push(neighbor);
        }
      }
    }
    return [];
  }

  play(cell) {
    if (this.done || !Number.isInteger(cell) || cell < 0 || cell >= this.board.length) {
      return null;
    }

    if (this.swap.available) {
      if (cell === this.firstMove) {
        const player = this.turn;
        this.decideSwap('swap');
        if (Array.isArray(this.moves)) this.moves.push({ type: 'swap', cell });
        return { player, cell, done: false, swapped: true };
      }
      if (this.board[cell] !== null) return null;
      this.decideSwap('keep');
    } else if (this.board[cell] !== null) {
      return null;
    }

    const player = this.turn;
    this.board[cell] = player;
    if (Array.isArray(this.moves)) this.moves.push({ type: 'place', cell });
    this.lastMove = cell;
    if (this.firstMove === null) {
      this.firstMove = cell;
      this.turn = 1 - player;
      this.swap.available = true;
      return { player, cell, done: false, swapAvailable: true };
    }

    const path = this.findWinningPath(player);
    if (path.length) {
      this.winner = player;
      this.winningPath = path;
      this.done = true;
    } else {
      this.turn = 1 - player;
    }
    return { player, cell, done: this.done, winner: this.winner, winningPath: path };
  }

  decideSwap(decision) {
    if (!this.swap.available || this.swap.decided || !['swap', 'keep'].includes(decision)) {
      return false;
    }
    this.swap = { available: false, decided: true, decision };
    if (decision === 'swap') {
      const secondPlayer = this.turn;
      this.board[this.firstMove] = secondPlayer;
      this.sides.reverse();
      this.turn = 1 - secondPlayer;
    }
    return true;
  }

  restart() {
    this.turn = this.first;
    this.board = Array(this.size * this.size).fill(null);
    this.moves = [];
    this.sides = ['horizontal', 'vertical'];
    this.swap = { available: false, decided: false, decision: null };
    this.firstMove = null;
    this.lastMove = null;
    this.winner = null;
    this.winningPath = [];
    this.done = false;
  }
}

export function hydrateHexGame(value) {
  if (!value || !hexSizes.includes(value.size) || !Array.isArray(value.players)) return null;
  const game = Object.assign(new HexGame(value.size, value.players), value);
  if (!Array.isArray(game.board) || game.board.length !== game.size * game.size) return null;
  game.sides = Array.isArray(value.sides) ? value.sides.slice() : ['horizontal', 'vertical'];
  game.swap = {
    available: Boolean(value.swap?.available),
    decided: Boolean(value.swap?.decided),
    decision: value.swap?.decision ?? null,
  };
  game.winningPath = Array.isArray(value.winningPath) ? value.winningPath.slice() : [];
  const validMoves =
    Array.isArray(value.moves) &&
    value.moves.every(
      (move) =>
        ['place', 'swap'].includes(move?.type) &&
        Number.isInteger(move?.cell) &&
        move.cell >= 0 &&
        move.cell < game.board.length,
    );
  game.moves = validMoves
    ? value.moves.map((move) => ({ type: move.type, cell: move.cell }))
    : null;
  return game;
}
