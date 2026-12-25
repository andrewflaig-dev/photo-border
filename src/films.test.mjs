import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dyes, FILMS } from './films.ts';

const sum = (row) => row.reduce((a, b) => a + b, 0);

test('neutral dyes change nothing', () => {
  const none = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  dyes(1, none).flat().forEach((v, i) => assert.ok(Math.abs(v - (i % 4 === 0 ? 1 : 0)) < 1e-9));
});
test('every film keeps grays gray before toning', () => {
  for (const { name, dyes } of FILMS) for (const row of dyes) assert.ok(Math.abs(sum(row) - 1) < 1e-9, name);
});
test('every film stays within range and has its own name', () => {
  assert.equal(new Set(FILMS.map((film) => film.name)).size, FILMS.length);
  for (const { name, black, white, contrast, grain } of FILMS)
    for (const v of [...black, ...white, contrast, grain]) assert.ok(v >= 0 && v <= 1, name);
});
