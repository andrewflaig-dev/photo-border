import { type SkImage, Skia } from '@shopify/react-native-skia';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { deleteTemp } from './savePhoto';

/**
 * Opens a photo no larger than `maxSize`. The phone decodes it first, which handles HEIC and
 * rotated photos and keeps huge ones from filling memory. PNG keeps transparency.
 */
export async function loadPhoto(uri: string, maxSize: number): Promise<SkImage> {
  const context = ImageManipulator.manipulate(uri, { maxWidth: maxSize, maxHeight: maxSize });
  const rendered = await context.renderAsync();
  const decoded = await rendered.saveAsync({ format: SaveFormat.PNG });
  rendered.release();
  context.release();
  try {
    const data = await Skia.Data.fromURI(decoded.uri);
    const photo = Skia.Image.MakeImageFromEncoded(data);
    if (!photo) throw new Error('Could not open this photo');
    return photo;
  } finally {
    deleteTemp(decoded.uri);
  }
}
