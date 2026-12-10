export default class Game {
  constructor(n, players) {
    this.n = n;
    this.players = players;
    this.turn = Math.random() < 0.5 ? 0 : 1;
    this.first = this.turn;
    this.edges = {};
    this.moves = [];
    this.lastMove = null;
    this.boxes = {};
    this.scores = [0, 0];
    this.streak = 0;
    this.done = false;
  }

  key(direction, row, column) {
    return `${direction}-${row}-${column}`;
  }

  restart() {
    this.turn = this.first;
    this.edges = {};
    this.moves = [];
    this.lastMove = null;
    this.boxes = {};
    this.scores = [0, 0];
    this.streak = 0;
    this.done = false;
  }

  play(direction, row, column) {
    const n = this.n;
    if (
      this.done ||
      !Number.isInteger(row) ||
      !Number.isInteger(column) ||
      row < 0 ||
      column < 0 ||
      !['h', 'v'].includes(direction) ||
      (direction === 'h' ? row >= n || column >= n - 1 : row >= n - 1 || column >= n)
    ) {
      return null;
    }

    const edge = this.key(direction, row, column);
    if (edge in this.edges) return null;

    const player = this.turn;
    this.edges[edge] = player;
    if (Array.isArray(this.moves)) this.moves.push({ direction, row, column });
    this.lastMove = edge;
    let count = 0;
    for (let y = 0; y < n - 1; y++) {
      for (let x = 0; x < n - 1; x++) {
        const box = `${y}-${x}`;
        const sides = [
          ['h', y, x],
          ['h', y + 1, x],
          ['v', y, x],
          ['v', y, x + 1],
        ];
        if (!(box in this.boxes) && sides.every((side) => this.key(...side) in this.edges)) {
          this.boxes[box] = player;
          this.scores[player]++;
          count++;
        }
      }
    }

    this.streak += count;
    this.done = Object.keys(this.boxes).length === (n - 1) ** 2;
    let ended = 0;
    if (!count || this.done) {
      ended = this.streak;
      this.streak = 0;
      if (!this.done) this.turn = 1 - player;
    }
    return { count, ended, p: player, done: this.done };
  }
}

export function hydrateGame(value) {
  if (!value) return null;
  const game = Object.assign(new Game(value.n, value.players), value);
  const validMoves =
    Array.isArray(value.moves) &&
    value.moves.every(
      (move) =>
        ['h', 'v'].includes(move?.direction) &&
        Number.isInteger(move?.row) &&
        Number.isInteger(move?.column),
    );
  game.moves = validMoves ? value.moves.map((move) => ({ ...move })) : null;
  const storedLastMove = Object.hasOwn(value, 'lastMove')
    ? value.lastMove
    : Object.keys(game.edges ?? {}).at(-1);
  game.lastMove =
    typeof storedLastMove === 'string' && storedLastMove in game.edges ? storedLastMove : null;
  return game;
}
