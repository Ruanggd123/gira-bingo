import test from 'node:test';
import assert from 'node:assert/strict';
import engine from './engine.js';
const { randomInt, shuffledBag, letterFor, newTiebreakSession, drawTiebreakStone, finishTiebreakContest, validTiebreakSession, validGame } = engine;

test('cada modo contém todas as pedras exatamente uma vez', () => {
  for (const total of [75, 90]) for (let run = 0; run < 100; run++) {
    const bag = shuffledBag(total);
    assert.equal(bag.length, total);
    assert.deepEqual([...bag].sort((a, b) => a - b), Array.from({ length: total }, (_, i) => i + 1));
  }
});

test('rejeita valores fora da faixa para evitar viés de módulo', () => {
  let calls = 0;
  const fakeCrypto = { getRandomValues(array) { array[0] = calls++ === 0 ? 0xffffffff : 7; return array; } };
  assert.equal(randomInt(10, fakeCrypto), 7);
  assert.equal(calls, 2);
});

test('identifica as letras das faixas de 75 bolas', () => {
  assert.deepEqual([1, 15, 16, 30, 31, 45, 46, 60, 61, 75].map(n => letterFor(n, 75)), ['B', 'B', 'I', 'I', 'N', 'N', 'G', 'G', 'O', 'O']);
  assert.equal(letterFor(90, 90), '');
});

test('valida partida salva antes de restaurar', () => {
  const bag = shuffledBag(75);
  assert.equal(validGame({ total: 75, bag, cursor: 20 }), true);
  assert.equal(validGame({ total: 75, bag: [...bag.slice(0, -1), bag[0]], cursor: 20 }), false);
  assert.equal(validGame({ total: 75, bag, cursor: 76 }), false);
});

test('desempate não repete número e encerra imediatamente na pedra máxima', () => {
  for (const total of [75, 90]) {
    const session = newTiebreakSession(total);
    const draws = [];
    while (session.phase === 'collecting') draws.push(drawTiebreakStone(session));
    assert.equal(new Set(draws.map(draw => draw.number)).size, draws.length);
    assert.equal(draws.at(-1).number, total);
    assert.equal(session.winner, draws.at(-1).id);
    assert.equal(validTiebreakSession(session, total), true);
    assert.throws(() => drawTiebreakStone(session));
  }
});

test('maior pedra encerra na primeira pessoa e encerramento manual escolhe a maior', () => {
  const immediate = newTiebreakSession(75);
  immediate.bag = [75, ...Array.from({ length: 74 }, (_, i) => i + 1)];
  assert.deepEqual(drawTiebreakStone(immediate), { id: 1, number: 75 });
  assert.equal(immediate.winner, 1);
  const regular = newTiebreakSession(90);
  regular.bag = [12, 49, 22, ...regular.bag.filter(n => ![12, 49, 22].includes(n))];
  drawTiebreakStone(regular); drawTiebreakStone(regular); drawTiebreakStone(regular);
  assert.deepEqual(finishTiebreakContest(regular), { highest: 49, winner: 2 });
  assert.equal(validTiebreakSession(regular, 90), true);
});

test('desempate não usa nem altera o saco da partida principal', () => {
  const game = { total: 90, bag: shuffledBag(90), cursor: 12 };
  const before = JSON.stringify(game);
  const session = newTiebreakSession(90);
  for (let i = 0; i < 5 && session.phase === 'collecting'; i++) drawTiebreakStone(session);
  if (session.phase === 'collecting') finishTiebreakContest(session);
  assert.equal(JSON.stringify(game), before);
  assert.equal(validTiebreakSession(session, 90), true);
});
