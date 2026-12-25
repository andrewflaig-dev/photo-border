// The browser preview downloads files, since websites can't add to a photo library.
export async function canSavePhotos(): Promise<boolean> {
  return true;
}

export async function savePhoto(bytes: Uint8Array, name: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const sharePhoto = savePhoto;

export function deleteTemp(_uri: string): void {}

/** Browsers can only draw standard colors here, so there is no color profile to look for. */
export function readStart(_uri: string): Uint8Array {
  return new Uint8Array();
}

export function clearOldCopies(): void {}
