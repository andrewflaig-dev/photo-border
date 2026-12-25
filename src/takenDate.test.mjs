import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withTakenDate } from './takenDate.ts';

const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xdb, 1, 2, 3]);

test('the date goes in right after the start and the rest stays the same', () => {
  const dated = Buffer.from(withTakenDate(jpeg, '2024:07:15 18:30:00'));
  const end = 4 + dated.readUInt16BE(4);
  const tiff = dated.subarray(12, end);
  const list = tiff.readUInt32BE(tiff.readUInt32BE(4) + 10);
  assert.equal(tiff.readUInt16BE(list + 2), 0x9003);
  const at = tiff.readUInt32BE(list + 10);
  assert.equal(tiff.toString('latin1', at, at + tiff.readUInt32BE(list + 6)), '2024:07:15 18:30:00\0');
  assert.deepEqual([...dated.subarray(0, 2), ...dated.subarray(end)], [...jpeg]);
});
test('photos without a usable date are left alone', () => {
  for (const date of [undefined, null, '', '0000:00:00 00:00:00', '    :  :     :  :  ', 'yesterday', 5]) assert.equal(withTakenDate(jpeg, date), jpeg);
});
