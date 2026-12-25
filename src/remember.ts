import { File, Paths } from 'expo-file-system';

// Small notes the app keeps between visits. If this fails, the app starts as if it were new.
const file = (name: string) => new File(Paths.document, `${name}.txt`);

export function recall(name: string): string {
  try {
    return file(name).exists ? file(name).textSync() : '';
  } catch {
    return '';
  }
}

export function remember(name: string, text: string): void {
  try {
    file(name).writeSync(text);
  } catch (error) {
    console.warn('Could not remember', name, error);
  }
}
