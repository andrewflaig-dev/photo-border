import { BlendMode, ClipOp, FilterMode, MipmapMode, type SkCanvas, type SkImage, Skia, type SkJSIInstance, TileMode } from '@shopify/react-native-skia';

import type { Film } from './films';
import { fitOnPaper, type Paper } from './geometry';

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
 * Draws the finished print with its border, with no film for the original colors.
 * `scale` shrinks it for the screen. The preview and the saved file both use this, so what you see is what gets saved.
 */
export function drawPrint(canvas: SkCanvas, photo: SkImage, paper: Paper, border: number, color: string, film: Film | null, scale = 1): void {
  // Paints and shaders hold on to the whole photo. Without freeing them here, photos pile up in
  // memory until the phone closes the app.
  const used: SkJSIInstance<string>[] = [];
  const use = <T extends SkJSIInstance<string>>(item: T): T => {
    used.push(item);
    return item;
  };

  canvas.save();
  try {
    canvas.scale(scale, scale);
    canvas.drawColor(Skia.Color(color));

    const { x, y, width, height } = fitOnPaper({ width: photo.width(), height: photo.height() }, paper, border);
    const area = Skia.XYWHRect(x, y, width, height);
    canvas.clipRect(area, ClipOp.Intersect, true);

    // Thumbnails shrink the photo so much that it has to happen in steps, or fine detail turns into speckles.
    const thumbnail = scale <= 0.05;
    const paint = use(Skia.Paint());
    if (!film && !thumbnail) {
      canvas.drawImageRectCubic(photo, Skia.XYWHRect(0, 0, photo.width(), photo.height()), area, 1 / 3, 1 / 3, paint);
      return;
    }

    const place = use(Skia.Matrix());
    place.translate(x, y);
    place.scale(width / photo.width(), height / photo.height());
    const pixels = use(
      scale === 1
        ? photo.makeShaderCubic(TileMode.Clamp, TileMode.Clamp, 1 / 3, 1 / 3, place)
        : photo.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, thumbnail ? MipmapMode.Linear : MipmapMode.None, place)
    );
    if (!film) {
      paint.setShader(pixels);
      canvas.drawRect(area, paint);
      return;
    }

    if (!FILM_SHADER) throw new Error('The film shader did not compile');
    const settings = [...film.dyes.flat(), ...film.gamma, ...film.black, ...film.white, film.contrast];
    paint.setShader(use(FILM_SHADER.makeShaderWithChildren(settings, [pixels])));
    canvas.drawRect(area, paint);

    // At thumbnail size, grain turns into speckles.
    if (!thumbnail) {
      const grain = use(Skia.Paint());
      grain.setShader(use(Skia.Shader.MakeFractalNoise(0.6, 0.6, 3, 7, 0, 0)));
      // Shrinking a print averages its grain away, so previews need less to match the saved file.
      const strength = film.grain * Math.min(1, 2.8 * scale);
      grain.setColorFilter(use(Skia.ColorFilter.MakeMatrix(grayNoise(strength))));
      grain.setBlendMode(BlendMode.Overlay);
      canvas.drawRect(area, grain);
    }
  } finally {
    canvas.restore();
    for (const item of used) item.dispose();
  }
}
