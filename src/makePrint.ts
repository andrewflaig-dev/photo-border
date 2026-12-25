import { ImageFormat, type SkImage, Skia } from '@shopify/react-native-skia';
import { Platform } from 'react-native';

import { drawPrint } from './drawPrint';
import type { Film } from './films';
import type { Paper } from './geometry';
import { loadPhoto } from './loadPhoto';

/**
 * iPhone photos are in Display P3. A surface without a color space would copy their numbers without
 * converting them, and the print would look dull. Browsers can't choose one, so they use a plain surface.
 */
function makeSurface(width: number, height: number) {
  return Platform.OS === 'web' ? Skia.Surface.Make(width, height) : Skia.Surface.MakeOffscreen(width, height, { colorSpace: 'display-p3' });
}

/** Draws a print off screen. `scale` is its size on screen compared to the paper, and `density` the pixels per point. */
function renderPrint(photo: SkImage, paper: Paper, border: number, film: Film | null, scale = 1, density = 1): SkImage {
  const surface = makeSurface(Math.round(paper.width * scale * density), Math.round(paper.height * scale * density));
  if (!surface) throw new Error('Not enough memory to make this print');
  const canvas = surface.getCanvas();
  canvas.scale(density, density);
  drawPrint(canvas, photo, paper, border, film, scale);
  surface.flush();
  const print = surface.makeImageSnapshot();
  surface.dispose();
  return print;
}

/** Returns JPEG bytes of the finished print. The original is never changed. */
export async function makePrint(uri: string, paper: Paper, border: number, film: Film | null): Promise<Uint8Array> {
  const photo = await loadPhoto(uri, Math.max(paper.width, paper.height));
  const print = renderPrint(photo, paper, border, film);
  const bytes = print.encodeToBytes(ImageFormat.JPEG, 95);
  [print, photo].forEach((item) => item.dispose());
  return bytes;
}

/** Makes a small print for the screen, as an address that <Image> can show. */
export function makePreview(photo: SkImage, paper: Paper, border: number, film: Film | null, scale: number, density: number): string {
  const print = renderPrint(photo, paper, border, film, scale, density);
  const data = print.encodeToBase64(ImageFormat.JPEG, 92);
  print.dispose();
  return `data:image/jpeg;base64,${data}`;
}
