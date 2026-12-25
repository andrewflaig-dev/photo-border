import { BlendMode, ClipOp, FilterMode, MipmapMode, type SkCanvas, type SkImage, Skia, TileMode } from '@shopify/react-native-skia';

import type { Film } from './films';
import { fitInSquare, OUTPUT_SIZE } from './geometry';

// Pixels arrive multiplied by their transparency, so that is undone first and redone at the end.
const FILM_SHADER = Skia.RuntimeEffect.Make(`
uniform shader photo;
uniform float3 dyeRed;
uniform float3 dyeGreen;
uniform float3 dyeBlue;
uniform float3 gamma;
uniform float3 black;
uniform float3 white;
uniform float contrast;

half4 main(float2 at) {
  float4 pixel = photo.eval(at);
  if (pixel.a <= 0.0) return half4(0.0);
  float3 c = pixel.rgb / pixel.a;
  c = clamp(float3(dot(c, dyeRed), dot(c, dyeGreen), dot(c, dyeBlue)), 0.0, 1.0);
  c = pow(c, gamma);
  c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
  c = mix(black, white, c);
  return half4(half3(c * pixel.a), half(pixel.a));
}`);

/** Turns colored noise into gray noise of the given strength. A color filter runs after paint opacity, so the strength goes here. */
const grayNoise = (strength: number) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, strength];

/**
 * Draws the finished white-bordered print, with no film for the original colors.
 * The preview and the saved file both use this, so what you see is what gets saved.
 */
export function drawPrint(canvas: SkCanvas, photo: SkImage, border: number, film: Film | null, size = OUTPUT_SIZE): void {
  canvas.save();
  canvas.scale(size / OUTPUT_SIZE, size / OUTPUT_SIZE);
  canvas.drawColor(Skia.Color('white'));

  const { x, y, width, height } = fitInSquare(photo.width(), photo.height(), border);
  const area = Skia.XYWHRect(x, y, width, height);
  canvas.clipRect(area, ClipOp.Intersect, true);

  const paint = Skia.Paint();
  if (!film) {
    canvas.drawImageRectCubic(photo, Skia.XYWHRect(0, 0, photo.width(), photo.height()), area, 1 / 3, 1 / 3, paint);
    canvas.restore();
    return;
  }

  if (!FILM_SHADER) throw new Error('The film shader did not compile');
  const place = Skia.Matrix();
  place.translate(x, y);
  place.scale(width / photo.width(), height / photo.height());
  const pixels =
    size === OUTPUT_SIZE
      ? photo.makeShaderCubic(TileMode.Clamp, TileMode.Clamp, 1 / 3, 1 / 3, place)
      : photo.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, place);
  const settings = [...film.dyes.flat(), ...film.gamma, ...film.black, ...film.white, film.contrast];
  paint.setShader(FILM_SHADER.makeShaderWithChildren(settings, [pixels]));
  canvas.drawRect(area, paint);

  // At thumbnail size, grain turns into speckles.
  if (size > 200) {
    const grain = Skia.Paint();
    grain.setShader(Skia.Shader.MakeFractalNoise(0.6, 0.6, 3, 7, 0, 0));
    // Shrinking a print averages its grain away, so previews need less to match the saved file.
    const strength = film.grain * Math.min(1, (2.8 * size) / OUTPUT_SIZE);
    grain.setColorFilter(Skia.ColorFilter.MakeMatrix(grayNoise(strength)));
    grain.setBlendMode(BlendMode.Overlay);
    canvas.drawRect(area, grain);
  }
  canvas.restore();
}
