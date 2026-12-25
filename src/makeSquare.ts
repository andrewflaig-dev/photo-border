import { ImageFormat, Skia } from '@shopify/react-native-skia';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { fitInSquare, OUTPUT_SIZE } from './geometry';

const JPEG_QUALITY = 95;

/** Returns JPEG bytes of the photo centered on a white square. The original is never changed. */
export async function makeSquare(uri: string, border: number): Promise<{ bytes: Uint8Array; tempUri: string }> {
  // Let the phone decode first: this handles HEIC and rotated photos, and keeps huge photos
  // from filling memory. PNG keeps transparency so it lands on white instead of black.
  const context = ImageManipulator.manipulate(uri, { maxWidth: OUTPUT_SIZE, maxHeight: OUTPUT_SIZE });
  const rendered = await context.renderAsync();
  const decoded = await rendered.saveAsync({ format: SaveFormat.PNG });
  rendered.release();
  context.release();

  const data = await Skia.Data.fromURI(decoded.uri);
  const photo = Skia.Image.MakeImageFromEncoded(data);
  const surface = Skia.Surface.Make(OUTPUT_SIZE, OUTPUT_SIZE);
  if (!photo || !surface) throw new Error('Could not open this photo');

  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('white'));
  const { x, y, width, height } = fitInSquare(photo.width(), photo.height(), border);
  canvas.drawImageRectCubic(
    photo,
    Skia.XYWHRect(0, 0, photo.width(), photo.height()),
    Skia.XYWHRect(x, y, width, height),
    1 / 3,
    1 / 3
  );
  surface.flush();

  const result = surface.makeImageSnapshot();
  const bytes = result.encodeToBytes(ImageFormat.JPEG, JPEG_QUALITY);
  [result, photo, data, surface].forEach((item) => item.dispose());
  return { bytes, tempUri: decoded.uri };
}
