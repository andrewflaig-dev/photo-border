import { Directory, File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { Platform } from 'react-native';

/** Asks only for permission to add photos, never to read the whole library. */
export async function canSavePhotos(): Promise<boolean> {
  // Android 11 and newer let apps add their own photos without asking.
  if (Platform.OS === 'android' && Platform.Version >= 30) return true;
  return (await requestPermissionsAsync(true)).granted;
}

export async function savePhoto(bytes: Uint8Array, name: string): Promise<void> {
  const file = new File(Paths.cache, name);
  try {
    await file.write(bytes);
    await Asset.create(file.uri);
  } finally {
    deleteTemp(file.uri);
  }
}

/** The first part of a file, enough for a picture's header. */
export function readStart(uri: string): Uint8Array {
  const handle = new File(uri).open();
  try {
    return handle.readBytesSync(64 * 1024);
  } finally {
    handle.close();
  }
}

/** Deletes copies the photo picker made last time, in case the app was closed before they were saved. */
export function clearPickedPhotos(): void {
  try {
    const folder = new Directory(Paths.cache, 'ImagePicker');
    if (folder.exists) folder.delete();
  } catch (error) {
    console.warn('Could not delete old photo copies', error);
  }
}

/** Never throws, so a leftover file can't make a saved photo count as failed. */
export function deleteTemp(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('Could not delete a temporary file', error);
  }
}
