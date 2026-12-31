import test from 'node:test';
import assert from 'node:assert/strict';
import engine from './engine.js';
const { randomInt, shuffledBag, letterFor, newTiebreakSession, drawTiebreakStone, finishTiebreakRound, startNextTiebreakRound, validTiebreakSession, validGame } = engine;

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

test('desempate sorteia uma pedra por pessoa, permite empate e repete só entre empatados', () => {
  const session = newTiebreakSession();
  const numbers = [41, 41, 12, 7, 39];
  const fakeCrypto = { getRandomValues(array) { array[0] = numbers.shift(); return array; } };
  assert.deepEqual(drawTiebreakStone(session, 75, fakeCrypto), { id: 1, number: 42 });
  assert.deepEqual(drawTiebreakStone(session, 75, fakeCrypto), { id: 2, number: 42 });
  assert.deepEqual(drawTiebreakStone(session, 75, fakeCrypto), { id: 3, number: 13 });
  assert.deepEqual(finishTiebreakRound(session), { highest: 42, contenders: [1, 2] });
  assert.equal(session.phase, 'tied');
  startNextTiebreakRound(session);
  assert.deepEqual(drawTiebreakStone(session, 75, fakeCrypto), { id: 1, number: 8 });
  assert.deepEqual(drawTiebreakStone(session, 75, fakeCrypto), { id: 2, number: 40 });
  assert.equal(session.phase, 'finished');
  assert.deepEqual(session.contenders, [2]);
  assert.equal(validTiebreakSession(session, 75), true);
});

test('desempate não usa nem altera o saco da partida principal', () => {
  const game = { total: 90, bag: shuffledBag(90), cursor: 12 };
  const before = JSON.stringify(game);
  const session = newTiebreakSession();
  for (let i = 0; i < 5; i++) drawTiebreakStone(session, 90);
  finishTiebreakRound(session);
  assert.equal(JSON.stringify(game), before);
  assert.equal(validTiebreakSession(session, 90), true);
});
