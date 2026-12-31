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

function newTiebreakSession(total, cryptoSource = globalThis.crypto) {
  return { total, bag: shuffledBag(total, cryptoSource), cursor: 0, draws: [], phase: 'collecting', winner: null };
}

function drawTiebreakStone(session) {
  if (session.phase !== 'collecting' || session.cursor >= session.total) throw new Error('Disputa encerrada');
  const draw = { id: session.cursor + 1, number: session.bag[session.cursor] };
  session.draws.push(draw);
  session.cursor += 1;
  if (draw.number === session.total) {
    session.phase = 'finished';
    session.winner = draw.id;
  }
  return draw;
}

function finishTiebreakContest(session) {
  if (session.phase !== 'collecting' || session.draws.length < 2) throw new Error('Pelo menos duas pessoas precisam puxar uma pedra');
  const highest = Math.max(...session.draws.map(draw => draw.number));
  session.winner = session.draws.find(draw => draw.number === highest).id;
  session.phase = 'finished';
  return { highest, winner: session.winner };
}

function validTiebreakSession(session, total) {
  if (!session || session.total !== total || !['collecting', 'finished'].includes(session.phase)
    || !validGame({ total, bag: session.bag, cursor: session.cursor })
    || !Array.isArray(session.draws) || session.draws.length !== session.cursor
    || !session.draws.every((draw, index) => draw && draw.id === index + 1 && draw.number === session.bag[index])) return false;
  const highestDraw = session.draws.reduce((best, draw) => !best || draw.number > best.number ? draw : best, null);
  return session.phase === 'collecting'
    ? session.winner === null && (!highestDraw || highestDraw.number < total)
    : Boolean(highestDraw && session.winner === highestDraw.id);
}

function validGame(game) {
  if (!game || (game.total !== 75 && game.total !== 90) || !Array.isArray(game.bag) || game.bag.length !== game.total || !Number.isInteger(game.cursor) || game.cursor < 0 || game.cursor > game.total) return false;
  const seen = new Set(game.bag);
  return seen.size === game.total && game.bag.every(n => Number.isInteger(n) && n >= 1 && n <= game.total);
}

const BingoEngine = { randomInt, shuffledBag, letterFor, newTiebreakSession, drawTiebreakStone, finishTiebreakContest, validTiebreakSession, validGame };
if (typeof window !== 'undefined') window.BingoEngine = BingoEngine;
if (typeof module !== 'undefined') module.exports = BingoEngine;
