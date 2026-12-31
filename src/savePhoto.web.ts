// The browser preview downloads files, since websites can't add to a photo library.
export async function canSavePhotos(): Promise<boolean> {
  return true;
}

export async function writePhoto(bytes: Uint8Array, _name: string): Promise<string> {
  return URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }));
}

export async function savePhoto(bytes: Uint8Array, name: string): Promise<string> {
  const url = await writePhoto(bytes, name);
  await sharePhoto(url, name);
  return url;
}

export async function sharePhoto(url: string, name = 'photo-border.jpg'): Promise<void> {
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
}

export const canShareMany = true;

export async function sharePhotos(uris: string[]): Promise<void> {
  for (const [i, uri] of uris.entries()) await sharePhoto(uri, `photo-border-${i + 1}.jpg`);
}

export function deleteTemp(_uri: string): void {}

/** Browsers can only draw standard colors here, so there is no color profile to look for. */
export function readStart(_uri: string): Uint8Array {
  return new Uint8Array();
}

export function clearOldCopies(): void {}
