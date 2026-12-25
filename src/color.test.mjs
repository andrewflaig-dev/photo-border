import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colorAt, hexToHsv, hsvToHex, isColor, p3ToStandard, rgbToHex, withHue } from './color.ts';

test('colors survive the trip to the sliders and back', () => {
  for (const hex of ['#ffffff', '#000000', '#f4ecd8', '#ff0000', '#00ff00', '#0000ff', '#7f8081', '#123456', '#fe01dc']) assert.equal(hsvToHex(hexToHsv(hex)), hex);
  for (let i = 0; i < 0xffffff; i += 40503) {
    const hex = '#' + i.toString(16).padStart(6, '0');
    assert.equal(hsvToHex(hexToHsv(hex)), hex);
  }
});
test('hue slider ends are both red', () => {
  assert.equal(hsvToHex({ h: 0, s: 1, v: 1 }), '#ff0000');
  assert.equal(hsvToHex({ h: 360, s: 1, v: 1 }), '#ff0000');
});
test('changing the hue always shows, even from white, gray or black', () => {
  for (const hex of ['#ffffff', '#808080', '#000000']) assert.notEqual(hsvToHex(withHue(hexToHsv(hex), 200)), hex);
});
test('the eyedropper averages a patch and stays inside the photo', () => {
  const data = [0, 0, 0, 255, 90, 90, 90, 255, 180, 180, 180, 255, 10, 200, 30, 255];
  const row = { width: 4, height: 1, data };
  assert.equal(rgbToHex(colorAt(row, 0.3, 0.5)), '#5a5a5a');
  assert.deepEqual(colorAt(row, -5, 9), { r: 45, g: 45, b: 45 });
  assert.deepEqual(colorAt(row, 7, -1), { r: 95, g: 190, b: 105 });
});
test('Display P3 colors are converted, and grays stay the same', () => {
  for (const n of [0, 60, 128, 255]) assert.equal(rgbToHex(p3ToStandard({ r: n, g: n, b: n })), rgbToHex({ r: n, g: n, b: n }));
  assert.equal(rgbToHex(p3ToStandard({ r: 234, g: 51, b: 35 })), '#ff0000');
});
test('only full lowercase color codes count as colors', () => {
  assert.ok(isColor('#a1b2c3'));
  for (const value of ['red', '#fff', '#GGGGGG', '#a1b2c3d', 5, null, undefined]) assert.ok(!isColor(value), String(value));
});
