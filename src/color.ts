export type RGB = { r: number; g: number; b: number };
/** Hue from 0 to 360, strength and brightness from 0 to 1. */
export type HSV = { h: number; s: number; v: number };
export type Pixels = { width: number; height: number; data: ArrayLike<number> };

export const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/.test(value);

export const rgbToHex = ({ r, g, b }: RGB): string => '#' + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');

export function hsvToHex({ h, s, v }: HSV): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return rgbToHex({ r: channel(5), g: channel(3), b: channel(1) });
}

export function hexToHsv(hex: string): HSV {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  const v = Math.max(r, g, b);
  const range = v - Math.min(r, g, b);
  if (range === 0) return { h: 0, s: 0, v };
  const h = v === r ? (g - b) / range : v === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return { h: (h * 60 + 360) % 360, s: range / v, v };
}

/** Changes the hue. White, grays and black have none to change, so they also get some color to show it. */
export const withHue = ({ s, v }: HSV, h: number): HSV => ({ h, s: s < 0.05 ? 0.35 : s, v: v < 0.15 ? 0.6 : v });

/** The average color of a small patch, so grain or one odd pixel doesn't decide it. `x` and `y` go from 0 to 1. */
export function colorAt({ width, height, data }: Pixels, x: number, y: number): RGB {
  const place = (at: number, size: number) => Math.min(size - 1, Math.max(0, Math.floor(at * size)));
  const [cx, cy] = [place(x, width), place(y, height)];
  const sum = { r: 0, g: 0, b: 0 };
  let count = 0;
  for (let py = Math.max(0, cy - 1); py <= Math.min(height - 1, cy + 1); py++)
    for (let px = Math.max(0, cx - 1); px <= Math.min(width - 1, cx + 1); px++) {
      const i = (py * width + px) * 4;
      sum.r += data[i];
      sum.g += data[i + 1];
      sum.b += data[i + 2];
      count++;
    }
  return { r: sum.r / count, g: sum.g / count, b: sum.b / count };
}

/** Turns an iPhone's Display P3 numbers into standard ones, which is what border colors are written in. */
export function p3ToStandard({ r, g, b }: RGB): RGB {
  const linear = (n: number) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4);
  const encoded = (n: number) => {
    const c = Math.min(1, Math.max(0, n));
    return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
  };
  const [lr, lg, lb] = [linear(r), linear(g), linear(b)];
  return {
    r: encoded(1.2249 * lr - 0.2249 * lg),
    g: encoded(-0.0421 * lr + 1.0421 * lg),
    b: encoded(-0.0196 * lr - 0.0786 * lg + 1.0982 * lb),
  };
}
