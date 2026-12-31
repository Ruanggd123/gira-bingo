import test from 'node:test';
import assert from 'node:assert/strict';
import engine from './engine.js';
const { randomInt, shuffledBag, letterFor, drawTiebreak, validTiebreak, validGame } = engine;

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

test('desempate usa duas pedras distintas e identifica a maior', () => {
  for (const total of [75, 90]) for (let run = 0; run < 100; run++) {
    const result = drawTiebreak(total);
    assert.equal(validTiebreak(result, total), true);
    assert.equal(result.winner, result.first > result.second ? 1 : 2);
  }
  assert.equal(validTiebreak({ first: 10, second: 10, winner: 1 }, 75), false);
});
