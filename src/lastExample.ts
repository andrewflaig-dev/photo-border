import { File, Paths } from 'expo-file-system';

// Remembers which example the app opened with. If this fails, the order is still random.
const file = () => new File(Paths.cache, 'last-example.txt');

export function readLastExample(): string {
  try {
    return file().exists ? file().textSync() : '';
  } catch {
    return '';
  }
}

export function writeLastExample(title: string): void {
  try {
    file().writeSync(title);
  } catch (error) {
    console.warn('Could not remember the example photo', error);
  }
}
