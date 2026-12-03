// Números grandes da mesa abreviados (1,5k, 196k, 1,9M) e o teto do servidor como "999M+".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compactNumber, fullNumber, isCompacted, NUMBER_CAP } from '../src/ui/compactNumber.ts';

test('abrevia com vírgula, truncando, e para no teto do servidor', () => {
  const cases = [[0, '0'], [999, '999'], [-2, '-2'], [1000, '1k'], [1500, '1,5k'], [1999, '1,9k'], [9999, '9,9k'],
    [12345, '12k'], [196608, '196k'], [999_999, '999k'], [1_000_000, '1M'], [1_900_000, '1,9M'], [123_456_789, '123M'],
    [-1500, '-1,5k'], [NUMBER_CAP, '999M+'], [2_147_483_647, '999M+'], [-NUMBER_CAP, '-999M+']];
  for (const [n, text] of cases) assert.equal(compactNumber(n), text, String(n));
});

test('o número inteiro fica para o balão', () => {
  assert.equal(fullNumber(196608), '196.608');
  assert.equal(fullNumber(NUMBER_CAP), '999.999.999 ou mais');
  assert.equal(isCompacted(999), false);
  assert.equal(isCompacted(-1000), true);
});
