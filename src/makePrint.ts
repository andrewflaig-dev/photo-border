import { ImageFormat, type SkImage, Skia } from '@shopify/react-native-skia';

import { drawPrint } from './drawPrint';
import type { Film } from './films';
import type { Paper } from './geometry';
import { type LoadedPhoto, loadPhoto } from './loadPhoto';

/**
 * Photos beyond standard colors need a surface that says so, or their numbers are copied without
 * converting them and the print looks dull. Standard photos keep their exact numbers, so they also
 * look right in apps that ignore a photo's color profile.
 */
function makeSurface(width: number, height: number, wide: boolean) {
  return wide ? Skia.Surface.MakeOffscreen(width, height, { colorSpace: 'display-p3' }) : Skia.Surface.Make(width, height);
}

/** Draws a print off screen. `scale` is its size on screen compared to the paper, and `density` the pixels per point. */
function renderPrint(photo: LoadedPhoto, paper: Paper, border: number, film: Film | null, scale = 1, density = 1): SkImage {
  const surface = makeSurface(Math.round(paper.width * scale * density), Math.round(paper.height * scale * density), photo.wide);
  if (!surface) throw new Error('Not enough memory to make this print');
  const canvas = surface.getCanvas();
  canvas.scale(density, density);
  drawPrint(canvas, photo.image, paper, border, film, scale);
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
  [print, photo.image].forEach((item) => item.dispose());
  return bytes;
}

/** Makes a small print for the screen, as an address that <Image> can show. */
export function makePreview(photo: LoadedPhoto, paper: Paper, border: number, film: Film | null, scale: number, density: number): string {
  const print = renderPrint(photo, paper, border, film, scale, density);
  const data = print.encodeToBase64(ImageFormat.JPEG, 92);
  print.dispose();
  return `data:image/jpeg;base64,${data}`;
}
