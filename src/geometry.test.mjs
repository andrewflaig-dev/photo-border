import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fillScale, fitOnPaper, PAPERS, PROFILE, SQUARE } from './geometry.ts';

const size = (width, height) => ({ width, height });
const square = size(2000, 2000);

test('landscape gets white above and below', () => {
  assert.deepEqual(fitOnPaper(size(4000, 3000), square, 0), { x: 0, y: 250, width: 2000, height: 1500 });
});
test('portrait gets white left and right', () => {
  assert.deepEqual(fitOnPaper(size(3000, 4000), square, 0), { x: 250, y: 0, width: 1500, height: 2000 });
});
test('extra border applies on every side', () => {
  assert.deepEqual(fitOnPaper(size(500, 500), square, 0.1), { x: 200, y: 200, width: 1600, height: 1600 });
});
test('extreme panorama stays visible', () => {
  assert.equal(fitOnPaper(size(100000, 1), square, 0).height, 1);
});
test('the border is the same thickness on every side of a paper that is not square', () => {
  assert.deepEqual(fitOnPaper(size(800, 1800), size(1000, 2000), 0.1), { x: 100, y: 100, width: 800, height: 1800 });
});
test('each paper matches its ratio, and every photo keeps its border and proportions', () => {
  for (const paper of PAPERS) {
    const [w, h] = paper.ratio.split(':').map(Number);
    assert.equal(paper.width * h, paper.height * w, paper.ratio);
    for (const photo of [size(4032, 3024), size(3024, 4032), size(1000, 1000), size(6000, 1500)])
      for (const border of [0.03, 0.07, 0.12]) {
        const at = fitOnPaper(photo, paper, border);
        const edge = border * 2160 - 1;
        assert.ok(at.x >= edge && at.y >= edge && at.x + at.width <= paper.width - edge && at.y + at.height <= paper.height - edge);
        assert.ok(Math.abs(at.width / at.height - photo.width / photo.height) < 0.01);
      }
  }
});
test('a profile shows 3:4 in full and cuts an eighth off each side of a square', () => {
  const tile = size(300, 400);
  assert.equal(PROFILE.ratio, '3:4');
  assert.equal(PROFILE.width * fillScale(PROFILE, tile), 300);
  assert.equal(PROFILE.height * fillScale(PROFILE, tile), 400);
  assert.equal(SQUARE.ratio, '1:1');
  assert.equal(SQUARE.width * fillScale(SQUARE, tile), 400);
});
