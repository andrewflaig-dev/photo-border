import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shuffledOrder } from './order.ts';

test('every photo appears once and the last one never comes first', () => {
  for (let last = -1; last < 30; last++)
    for (let run = 0; run < 200; run++) {
      const order = shuffledOrder(30, last);
      assert.notEqual(order[0], last);
      assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: 30 }, (_, i) => i));
    }
});
