import assert from 'node:assert/strict';
import { test } from 'node:test';
import { oneAtATime } from './oneAtATime.ts';

test('jobs never overlap, and a failed one does not stop the rest', async () => {
  const queue = oneAtATime();
  let running = 0;
  const job = (result) => async () => {
    assert.equal(++running, 1);
    await new Promise((done) => setTimeout(done, 1));
    running--;
    if (result === 'fail') throw new Error('fail');
    return result;
  };
  const results = await Promise.allSettled([queue(job(1)), queue(job('fail')), queue(job(3))]);
  assert.deepEqual(results.map(({ status, value }) => value ?? status), [1, 'rejected', 3]);
});
