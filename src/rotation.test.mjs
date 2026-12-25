import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rotate, START } from './rotation.ts';

const run = (...events) => events.reduce(rotate, START);
const turn = { type: 'turn' };
const loaded = (photo) => ({ type: 'loaded', photo });
const failed = (photo) => ({ type: 'failed', photo });

test('a photo waits its turn until it has loaded', () => {
  assert.equal(run(turn, turn).current, 0);
  assert.deepEqual(run(loaded(1), turn), { current: 1, next: 2, nextLoaded: false, leaving: 0 });
  assert.equal(run(loaded(1), turn, turn).current, 1);
});
test('a photo that fails to load is skipped while the current one stays', () => {
  assert.deepEqual(run(failed(1)), { current: 0, next: 2, nextLoaded: false, leaving: null });
  assert.equal(run(failed(1), loaded(2), turn).current, 2);
  assert.equal(run(loaded(1), failed(1), turn).current, 0);
});
test('if the current photo is lost, the next one replaces it', () => {
  assert.equal(run(loaded(1), failed(0)).current, 1);
});
test('late news about old photos changes nothing', () => {
  const state = run(loaded(1), turn, { type: 'faded' });
  assert.deepEqual([loaded(0), failed(0), loaded(1)].reduce(rotate, state), state);
});
