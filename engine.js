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

function newTiebreakSession() {
  return { phase: 'collecting', round: 1, nextId: 1, contenders: [], rounds: [{ draws: [] }] };
}

function finishTiebreakRound(session) {
  const draws = session.rounds.at(-1).draws;
  if (session.phase !== 'collecting' && session.phase !== 'replay') throw new Error('Rodada encerrada');
  if (draws.length < 2) throw new Error('Pelo menos duas pessoas precisam puxar uma pedra');
  const highest = Math.max(...draws.map(draw => draw.number));
  session.contenders = draws.filter(draw => draw.number === highest).map(draw => draw.id);
  session.phase = session.contenders.length === 1 ? 'finished' : 'tied';
  return { highest, contenders: [...session.contenders] };
}

function drawTiebreakStone(session, total, cryptoSource = globalThis.crypto) {
  if (total !== 75 && total !== 90) throw new RangeError('Modo inválido');
  if (session.phase !== 'collecting' && session.phase !== 'replay') throw new Error('Inicie uma rodada');
  const draws = session.rounds.at(-1).draws;
  const id = session.phase === 'collecting' ? session.nextId++ : session.contenders[draws.length];
  if (!id) throw new Error('Todos já puxaram nesta rodada');
  const draw = { id, number: randomInt(total, cryptoSource) + 1 };
  draws.push(draw);
  if (session.phase === 'replay' && draws.length === session.contenders.length) finishTiebreakRound(session);
  return draw;
}

function startNextTiebreakRound(session) {
  if (session.phase !== 'tied') throw new Error('Não há empate para repetir');
  session.round += 1;
  session.phase = 'replay';
  session.rounds.push({ draws: [] });
}

function validTiebreakSession(session, total) {
  if (!session || !['collecting', 'replay', 'tied', 'finished'].includes(session.phase)
    || !Number.isInteger(session.round) || session.round < 1 || session.round > 100
    || !Number.isInteger(session.nextId) || session.nextId < 1 || session.nextId > 1000
    || !Array.isArray(session.rounds) || session.rounds.length !== session.round
    || !Array.isArray(session.contenders) || session.contenders.some(id => !Number.isInteger(id) || id < 1 || id >= session.nextId)) return false;
  return session.rounds.every(round => Array.isArray(round.draws)
    && new Set(round.draws.map(draw => draw.id)).size === round.draws.length
    && round.draws.every(draw => Number.isInteger(draw.id) && draw.id >= 1 && draw.id < session.nextId
      && Number.isInteger(draw.number) && draw.number >= 1 && draw.number <= total));
}

function validGame(game) {
  if (!game || (game.total !== 75 && game.total !== 90) || !Array.isArray(game.bag) || game.bag.length !== game.total || !Number.isInteger(game.cursor) || game.cursor < 0 || game.cursor > game.total) return false;
  const seen = new Set(game.bag);
  return seen.size === game.total && game.bag.every(n => Number.isInteger(n) && n >= 1 && n <= game.total);
}

const BingoEngine = { randomInt, shuffledBag, letterFor, newTiebreakSession, drawTiebreakStone, finishTiebreakRound, startNextTiebreakRound, validTiebreakSession, validGame };
if (typeof window !== 'undefined') window.BingoEngine = BingoEngine;
if (typeof module !== 'undefined') module.exports = BingoEngine;
