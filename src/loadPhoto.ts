import { type SkImage, Skia } from '@shopify/react-native-skia';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { hasColorProfile } from './png';
import { deleteTemp, readStart } from './savePhoto';

/** `wide` is true when the colors go beyond standard sRGB. */
export type LoadedPhoto = { image: SkImage; wide: boolean };

/** Has the phone decode a photo into a temporary PNG, and returns its address. */
async function decode(uri: string, maxSize: number): Promise<string> {
  const context = ImageManipulator.manipulate(uri, { maxWidth: maxSize, maxHeight: maxSize });
  try {
    const rendered = await context.renderAsync();
    try {
      return (await rendered.saveAsync({ format: SaveFormat.PNG })).uri;
    } finally {
      rendered.release();
    }
  } finally {
    context.release();
  }
}

/**
 * Opens a photo no larger than `maxSize`. The phone decodes it first, which handles HEIC and
 * rotated photos and keeps huge ones from filling memory. PNG keeps transparency.
 */
export async function loadPhoto(uri: string, maxSize: number): Promise<LoadedPhoto> {
  const png = await decode(uri, maxSize);
  try {
    const wide = hasColorProfile(readStart(png));
    const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(png));
    if (!image) throw new Error('Could not open this photo');
    return { image, wide };
  } finally {
    deleteTemp(png);
  }
}
