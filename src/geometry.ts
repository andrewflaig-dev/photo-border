/** Every saved photo is exactly this many pixels wide and tall. */
export const OUTPUT_SIZE = 2160;

export type Rect = { x: number; y: number; width: number; height: number };

/**
 * Where to draw a photo inside the square so the whole photo is visible, centered,
 * and at least `border` (a fraction of the square, 0 to 0.5) from every edge.
 */
export function fitInSquare(width: number, height: number, border: number, size = OUTPUT_SIZE): Rect {
  const available = size * (1 - 2 * border);
  const scale = available / Math.max(width, height);
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  return { x: Math.round((size - w) / 2), y: Math.round((size - h) / 2), width: w, height: h };
}
