import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitInSquare } from './geometry.ts';

test('landscape gets white above and below', () => {
  assert.deepEqual(fitInSquare(4000, 3000, 0, 2000), { x: 0, y: 250, width: 2000, height: 1500 });
});
test('portrait gets white left and right', () => {
  assert.deepEqual(fitInSquare(3000, 4000, 0, 2000), { x: 250, y: 0, width: 1500, height: 2000 });
});
test('extra border applies on every side', () => {
  assert.deepEqual(fitInSquare(500, 500, 0.1, 2000), { x: 200, y: 200, width: 1600, height: 1600 });
});
test('extreme panorama stays visible', () => {
  assert.equal(fitInSquare(100000, 1, 0, 2000).height, 1);
});
