const maxErrors = 8;
const legacyMaxErrors = 6;

export function hangmanErrorLimit(game) {
  return Number.isInteger(game?.maxErrors) && game.maxErrors > 0 ? game.maxErrors : legacyMaxErrors;
}

export function normalizeLetter(letter) {
  const uppercase = letter.toLocaleUpperCase();
  if (uppercase === 'Ñ') return uppercase;
  return uppercase.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizeWord(word) {
  return word.trim().normalize('NFC').toLocaleUpperCase();
}

export default class HangmanGame {
  constructor(word, players, proposer = 0) {
    const normalized = normalizeWord(word);
    if (!/^[A-ZÑÁÉÍÓÚÜ]{3,12}$/i.test(normalized)) {
      throw new Error('Word must contain 3 to 12 Spanish letters.');
    }
    this.word = normalized;
    this.players = players;
    this.proposer = proposer;
    this.guesser = 1 - proposer;
    this.guessed = [];
    this.errors = 0;
    this.maxErrors = maxErrors;
    this.done = false;
    this.winner = null;
    this.turn = this.guesser;
  }

  guess(letter) {
    if (this.done || typeof letter !== 'string' || !/^[A-ZÑÁÉÍÓÚÜ]$/i.test(letter)) return null;
    const normalized = normalizeLetter(letter);
    if (this.guessed.includes(normalized)) return null;
    this.guessed.push(normalized);
    if (![...this.word].some((character) => normalizeLetter(character) === normalized)) {
      this.errors += 1;
    }
    const solved = [...this.word].every((character) =>
      this.guessed.includes(normalizeLetter(character)),
    );
    if (solved || this.errors >= hangmanErrorLimit(this)) {
      this.done = true;
      this.winner = solved ? this.guesser : this.proposer;
    }
    return { done: this.done, winner: this.winner, errors: this.errors, solved };
  }
}

export { maxErrors };

export function hydrateHangmanGame(value) {
  if (!value || typeof value.word !== 'string' || !Array.isArray(value.players)) return null;
  const game = Object.assign(Object.create(HangmanGame.prototype), value);
  game.players = value.players.map((player, index) =>
    player.name || player.autoPlayer ? player : { ...player, autoPlayer: index + 1 },
  );
  game.guessed = Array.isArray(value.guessed) ? value.guessed : [];
  game.maxErrors = hangmanErrorLimit(value);
  return game;
}
