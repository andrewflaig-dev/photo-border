import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasColorProfile } from './png.ts';

const part = (name, size) => {
  const bytes = Buffer.alloc(12 + size);
  bytes.writeUInt32BE(size, 0);
  bytes.write(name, 4, 'latin1');
  return bytes;
};
const png = (...parts) => Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), part('IHDR', 13), ...parts]);

test('a photo with a color profile is found, also after other parts', () => {
  assert.equal(hasColorProfile(png(part('iCCP', 500), part('IDAT', 100))), true);
  assert.equal(hasColorProfile(png(part('eXIf', 60), part('iCCP', 500), part('IDAT', 100))), true);
});
test('standard photos and cut off files have no color profile', () => {
  assert.equal(hasColorProfile(png(part('sRGB', 1), part('IDAT', 100))), false);
  assert.equal(hasColorProfile(png(part('IDAT', 100), part('iCCP', 500))), false);
  assert.equal(hasColorProfile(png(part('eXIf', 60)).subarray(0, 50)), false);
  assert.equal(hasColorProfile(new Uint8Array()), false);
});
