export function recall(name: string): string {
  return localStorage.getItem(name) ?? '';
}

export function remember(name: string, text: string): void {
  localStorage.setItem(name, text);
}
