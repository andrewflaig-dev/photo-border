import { type SkImage, Skia } from '@shopify/react-native-skia';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { oneAtATime } from './oneAtATime';
import { hasColorProfile } from './png';
import { deleteTemp, readStart } from './savePhoto';

/** `wide` is true when the colors go beyond standard sRGB. */
export type LoadedPhoto = { image: SkImage; wide: boolean };

// Decoding several big photos at once can use so much memory that the phone closes the app.
const queue = oneAtATime();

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
 * `wanted` is asked when its turn comes, so photos that were only passed by are skipped.
 */
export function loadPhoto(uri: string, maxSize: number, wanted = () => true): Promise<LoadedPhoto> {
  return queue(async () => {
    if (!wanted()) throw new Error('No longer needed');
    return open(uri, maxSize);
  });
}

async function open(uri: string, maxSize: number): Promise<LoadedPhoto> {
  const png = await decode(uri, maxSize);
  try {
    const wide = hasColorProfile(readStart(png));
    const data = await Skia.Data.fromURI(png);
    try {
      const image = Skia.Image.MakeImageFromEncoded(data);
      if (!image) throw new Error('Could not open this photo');
      return { image, wide };
    } finally {
      data.dispose();
    }
  } finally {
    deleteTemp(png);
  }
}
