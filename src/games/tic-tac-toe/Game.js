export const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export default class TicTacToeGame {
  constructor(players, random = Math.random) {
    this.players = players;
    this.xPlayer = random() < 0.5 ? 0 : 1;
    this.restart();
  }

  restart() {
    this.turn = this.xPlayer;
    this.board = Array(9).fill(null);
    this.moves = [];
    this.winner = null;
    this.winningLine = null;
    this.done = false;
  }

  play(cell) {
    if (
      this.done ||
      !Number.isInteger(cell) ||
      cell < 0 ||
      cell >= this.board.length ||
      this.board[cell] !== null
    ) {
      return null;
    }

    const player = this.turn;
    this.board[cell] = player;
    if (Array.isArray(this.moves)) this.moves.push({ cell });
    this.winningLine =
      winningLines.find((line) => line.every((position) => this.board[position] === player)) ??
      null;

    if (this.winningLine) {
      this.winner = player;
      this.done = true;
    } else if (this.board.every((value) => value !== null)) {
      this.done = true;
    } else {
      this.turn = 1 - player;
    }

    return {
      player,
      winner: this.winner,
      winningLine: this.winningLine,
      draw: this.done && this.winner === null,
      done: this.done,
    };
  }
}

export function hydrateTicTacToeGame(value) {
  if (!value) return null;
  const game = Object.assign(new TicTacToeGame(value.players), value);
  const validMoves =
    Array.isArray(value.moves) &&
    value.moves.every((move) => Number.isInteger(move?.cell) && move.cell >= 0 && move.cell < 9);
  game.moves = validMoves ? value.moves.map((move) => ({ cell: move.cell })) : null;
  return game;
}
