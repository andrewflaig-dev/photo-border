import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOOKS, toneMatrix } from './looks.ts';

const apply = (m, rgb) => [0, 1, 2].map((r) => rgb.reduce((sum, v, c) => sum + v * m[r * 5 + c], m[r * 5 + 4]));
const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} vs ${b}`));

test('neutral settings change nothing', () => {
  const m = toneMatrix({ saturation: 1, contrast: 1, tint: [1, 1, 1], fade: [0, 0, 0] });
  near(apply(m, [0.2, 0.5, 0.9]), [0.2, 0.5, 0.9]);
});
test('contrast pivots on middle gray', () => {
  const m = toneMatrix({ saturation: 1, contrast: 1.5, tint: [1, 1, 1], fade: [0, 0, 0] });
  near(apply(m, [0.5, 0.5, 0.5]), [0.5, 0.5, 0.5]);
});
test('every look has a full matrix and leaves transparency alone', () => {
  for (const { matrix } of LOOKS) if (matrix) assert.deepEqual([matrix.length, ...matrix.slice(15)], [20, 0, 0, 0, 1, 0]);
});
