import { BlendMode, ClipOp, type SkCanvas, type SkImage, Skia, TileMode } from '@shopify/react-native-skia';

import { fitInSquare, OUTPUT_SIZE } from './geometry';
import type { Look } from './looks';

// Turns colored noise into solid gray noise.
const GRAY_NOISE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1];

/**
 * Draws the finished white-bordered print. The preview and the saved file both use this,
 * so what you see is what gets saved.
 */
export function drawPrint(canvas: SkCanvas, photo: SkImage, border: number, look: Look, size = OUTPUT_SIZE): void {
  canvas.save();
  canvas.scale(size / OUTPUT_SIZE, size / OUTPUT_SIZE);
  canvas.drawColor(Skia.Color('white'));

  const { x, y, width, height } = fitInSquare(photo.width(), photo.height(), border);
  const area = Skia.XYWHRect(x, y, width, height);
  canvas.clipRect(area, ClipOp.Intersect, true);

  const paint = Skia.Paint();
  if (look.matrix) paint.setColorFilter(Skia.ColorFilter.MakeMatrix(look.matrix));
  canvas.drawImageRectCubic(photo, Skia.XYWHRect(0, 0, photo.width(), photo.height()), area, 1 / 3, 1 / 3, paint);

  if (look.vignette > 0) {
    const shade = Skia.Paint();
    const center = Skia.Point(x + width / 2, y + height / 2);
    const colors = [Skia.Color('rgba(30,20,10,0)'), Skia.Color('rgba(30,20,10,0)'), Skia.Color(`rgba(30,20,10,${look.vignette})`)];
    shade.setShader(Skia.Shader.MakeRadialGradient(center, Math.hypot(width, height) / 2, colors, [0, 0.45, 1], TileMode.Clamp));
    canvas.drawRect(area, shade);
  }

  // At thumbnail size, grain turns into speckles.
  if (look.grain > 0 && size > 200) {
    const grain = Skia.Paint();
    grain.setShader(Skia.Shader.MakeFractalNoise(0.6, 0.6, 3, 7, 0, 0));
    grain.setColorFilter(Skia.ColorFilter.MakeMatrix(GRAY_NOISE));
    grain.setBlendMode(BlendMode.Overlay);
    // Shrinking a print averages its grain away, so previews need less to match the saved file.
    grain.setAlphaf(look.grain * Math.min(1, (2 * size) / OUTPUT_SIZE));
    canvas.drawRect(area, grain);
  }
  canvas.restore();
}
