import { AlphaType, ColorType, ImageFormat, type SkImage, Skia } from '@shopify/react-native-skia';

import type { Pixels } from './color';
import { drawPrint } from './drawPrint';
import type { Film } from './films';
import { fitOnPaper, type Paper } from './geometry';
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
function renderPrint(photo: LoadedPhoto, paper: Paper, border: number, color: string, film: Film | null, scale = 1, density = 1): SkImage {
  const surface = makeSurface(Math.round(paper.width * scale * density), Math.round(paper.height * scale * density), photo.wide);
  if (!surface) throw new Error('Not enough memory to make this print');
  try {
    const canvas = surface.getCanvas();
    canvas.scale(density, density);
    drawPrint(canvas, photo.image, paper, border, color, film, scale);
    surface.flush();
    return surface.makeImageSnapshot();
  } finally {
    surface.dispose();
  }
}

/** Returns JPEG bytes of the finished print. The original is never changed. */
export async function makePrint(uri: string, paper: Paper, border: number, color: string, film: Film | null): Promise<Uint8Array> {
  const photo = await loadPhoto(uri, Math.max(paper.width, paper.height));
  try {
    const print = renderPrint(photo, paper, border, color, film);
    try {
      return print.encodeToBytes(ImageFormat.JPEG, 95);
    } finally {
      print.dispose();
    }
  } finally {
    photo.image.dispose();
  }
}

/** Makes a small print for the screen, as an address that <Image> can show. */
export function makePreview(photo: LoadedPhoto, paper: Paper, border: number, color: string, film: Film | null, scale: number, density: number): string {
  const print = renderPrint(photo, paper, border, color, film, scale, density);
  try {
    return `data:image/jpeg;base64,${print.encodeToBase64(ImageFormat.JPEG, 92)}`;
  } finally {
    print.dispose();
  }
}

/** The colors of a photo with its filter, for the eyedropper. It is small and has no grain or border. */
export function readPixels(photo: LoadedPhoto, film: Film | null): Pixels {
  const { width, height } = fitOnPaper({ width: photo.image.width(), height: photo.image.height() }, { width: 400, height: 400 }, 0);
  const print = renderPrint(photo, { ratio: '', name: '', width, height }, 0, '#ffffff', film && { ...film, grain: 0 });
  try {
    const data = print.readPixels(0, 0, { width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul });
    if (!data) throw new Error('No pixels');
    return { width, height, data };
  } finally {
    print.dispose();
  }
}
