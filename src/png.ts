/**
 * Whether a PNG carries a color profile, given its first bytes. Phones only write one when the
 * colors aren't standard sRGB, such as Display P3 photos from an iPhone. It always comes before the pixels.
 */
export function hasColorProfile(png: Uint8Array): boolean {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  // After an 8-byte signature, each part is: length (4), name (4), content, checksum (4).
  for (let at = 8; at + 8 <= png.length; at += 12 + view.getUint32(at)) {
    const name = String.fromCharCode(...png.subarray(at + 4, at + 8));
    if (name === 'iCCP') return true;
    if (name === 'IDAT') return false;
  }
  return false;
}
