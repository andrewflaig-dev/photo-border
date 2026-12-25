import { ImageFormat, Skia } from '@shopify/react-native-skia';

import { drawPrint } from './drawPrint';
import type { Film } from './films';
import type { Paper } from './geometry';
import { loadPhoto } from './loadPhoto';

const JPEG_QUALITY = 95;

/** Returns JPEG bytes of the finished print. The original is never changed. */
export async function makePrint(uri: string, paper: Paper, border: number, film: Film | null): Promise<Uint8Array> {
  const photo = await loadPhoto(uri, Math.max(paper.width, paper.height));
  const surface = Skia.Surface.Make(paper.width, paper.height);
  if (!surface) throw new Error('Not enough memory to make this print');
  drawPrint(surface.getCanvas(), photo, paper, border, film);
  surface.flush();
  const result = surface.makeImageSnapshot();
  const bytes = result.encodeToBytes(ImageFormat.JPEG, JPEG_QUALITY);
  [result, photo, surface].forEach((item) => item.dispose());
  return bytes;
}
