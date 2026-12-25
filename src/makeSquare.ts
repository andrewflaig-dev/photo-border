import { ImageFormat, Skia } from '@shopify/react-native-skia';

import { drawPrint } from './drawPrint';
import { OUTPUT_SIZE } from './geometry';
import { loadPhoto } from './loadPhoto';
import type { Look } from './looks';

const JPEG_QUALITY = 95;

/** Returns JPEG bytes of the finished square print. The original is never changed. */
export async function makeSquare(uri: string, border: number, look: Look): Promise<Uint8Array> {
  const photo = await loadPhoto(uri, OUTPUT_SIZE);
  const surface = Skia.Surface.Make(OUTPUT_SIZE, OUTPUT_SIZE);
  if (!surface) throw new Error('Not enough memory to make this print');
  drawPrint(surface.getCanvas(), photo, border, look);
  surface.flush();
  const result = surface.makeImageSnapshot();
  const bytes = result.encodeToBytes(ImageFormat.JPEG, JPEG_QUALITY);
  [result, photo, surface].forEach((item) => item.dispose());
  return bytes;
}
