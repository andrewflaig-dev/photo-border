/**
 * Writes the date a photo was taken into a JPEG, so the copy sorts next to the original. `date` is
 * the original's own EXIF date, such as "2024:07:15 18:30:00". Without a usable one, nothing changes.
 * shortcut: no time zone, so a photo from abroad can sort a few hours off. Add OffsetTimeOriginal if that matters.
 */
export function withTakenDate(jpeg: Uint8Array, date: unknown): Uint8Array {
  if (typeof date !== 'string' || !/^[1-9]\d{3}:\d\d:\d\d \d\d:\d\d:\d\d$/.test(date)) return jpeg;
  // An EXIF block after the 2-byte start: marker, length, "Exif", then two lists with one entry each.
  // The first points to the second, which holds tag 0x9003 (the date taken). Offsets count from "MM".
  const header = [
    0xff, 0xe1, 0, 72, 0x45, 0x78, 0x69, 0x66, 0, 0,
    0x4d, 0x4d, 0, 42, 0, 0, 0, 8,
    0, 1, 0x87, 0x69, 0, 4, 0, 0, 0, 1, 0, 0, 0, 26, 0, 0, 0, 0,
    0, 1, 0x90, 0x03, 0, 2, 0, 0, 0, 20, 0, 0, 0, 44, 0, 0, 0, 0,
  ];
  const exif = [...header, ...Array.from(date, (character) => character.charCodeAt(0)), 0];
  const result = new Uint8Array(jpeg.length + exif.length);
  result.set(jpeg.subarray(0, 2));
  result.set(exif, 2);
  result.set(jpeg.subarray(2), 2 + exif.length);
  return result;
}
