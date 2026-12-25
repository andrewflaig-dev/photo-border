import { type SkImage, Skia } from '@shopify/react-native-skia';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { hasColorProfile } from './png';
import { deleteTemp, readStart } from './savePhoto';

/** `wide` is true when the colors go beyond standard sRGB. */
export type LoadedPhoto = { image: SkImage; wide: boolean };

/**
 * Opens a photo no larger than `maxSize`. The phone decodes it first, which handles HEIC and
 * rotated photos and keeps huge ones from filling memory. PNG keeps transparency.
 */
export async function loadPhoto(uri: string, maxSize: number): Promise<LoadedPhoto> {
  const context = ImageManipulator.manipulate(uri, { maxWidth: maxSize, maxHeight: maxSize });
  const rendered = await context.renderAsync();
  const decoded = await rendered.saveAsync({ format: SaveFormat.PNG });
  rendered.release();
  context.release();
  try {
    const data = await Skia.Data.fromURI(decoded.uri);
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (!image) throw new Error('Could not open this photo');
    return { image, wide: hasColorProfile(readStart(decoded.uri)) };
  } finally {
    deleteTemp(decoded.uri);
  }
}
