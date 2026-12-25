const KEY = 'last-example';

export function readLastExample(): string {
  return localStorage.getItem(KEY) ?? '';
}

export function writeLastExample(title: string): void {
  localStorage.setItem(KEY, title);
}
