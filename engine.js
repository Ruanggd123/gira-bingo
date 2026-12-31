function randomInt(max, cryptoSource = globalThis.crypto) {
  if (!Number.isSafeInteger(max) || max < 1 || max > 0x100000000) throw new RangeError('Limite inválido');
  const range = 0x100000000;
  const cutoff = range - (range % max);
  const value = new Uint32Array(1);
  do { cryptoSource.getRandomValues(value); } while (value[0] >= cutoff);
  return value[0] % max;
}

function shuffledBag(total, cryptoSource = globalThis.crypto) {
  if (total !== 75 && total !== 90) throw new RangeError('Modo inválido');
  const bag = Array.from({ length: total }, (_, i) => i + 1);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, cryptoSource);
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function letterFor(number, total) {
  return total === 75 ? 'BINGO'[Math.floor((number - 1) / 15)] : '';
}

function drawTiebreak(total, cryptoSource = globalThis.crypto) {
  const [first, second] = shuffledBag(total, cryptoSource);
  return { first, second, winner: first > second ? 1 : 2 };
}

function validTiebreak(result, total) {
  return result && Number.isInteger(result.first) && Number.isInteger(result.second)
    && result.first >= 1 && result.first <= total && result.second >= 1 && result.second <= total
    && result.first !== result.second && result.winner === (result.first > result.second ? 1 : 2);
}

function validGame(game) {
  if (!game || (game.total !== 75 && game.total !== 90) || !Array.isArray(game.bag) || game.bag.length !== game.total || !Number.isInteger(game.cursor) || game.cursor < 0 || game.cursor > game.total) return false;
  const seen = new Set(game.bag);
  return seen.size === game.total && game.bag.every(n => Number.isInteger(n) && n >= 1 && n <= game.total);
}

const BingoEngine = { randomInt, shuffledBag, letterFor, drawTiebreak, validTiebreak, validGame };
if (typeof window !== 'undefined') window.BingoEngine = BingoEngine;
if (typeof module !== 'undefined') module.exports = BingoEngine;
