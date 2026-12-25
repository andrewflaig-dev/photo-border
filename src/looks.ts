export type Look = {
  id: string;
  label: string;
  /** 4x5 color matrix, or null to leave the photo's colors alone. */
  matrix: number[] | null;
  /** Strength of the film grain, 0 to 1. */
  grain: number;
  /** How much the corners darken, 0 to 1. */
  vignette: number;
};

type Tone = {
  saturation: number;
  contrast: number;
  /** Red, green and blue strength. */
  tint: [number, number, number];
  /** Red, green and blue added to the shadows, like a print that has faded. */
  fade: [number, number, number];
};

export function toneMatrix({ saturation: s, contrast, tint, fade }: Tone): number[] {
  const gray = [0.2126, 0.7152, 0.0722];
  return [0, 1, 2].flatMap((row) => {
    const scale = contrast * tint[row] * (1 - fade[row]);
    const mix = gray.map((g, column) => scale * (g * (1 - s) + (row === column ? s : 0)));
    return [...mix, 0, fade[row] + (tint[row] * (1 - fade[row]) * (1 - contrast)) / 2];
  }).concat([0, 0, 0, 1, 0]);
}

export const LOOKS: Look[] = [
  { id: 'original', label: 'As shot', matrix: null, grain: 0, vignette: 0 },
  {
    id: 'ridge',
    label: 'Ridge',
    matrix: toneMatrix({ saturation: 0.68, contrast: 0.92, tint: [0.98, 1, 1.02], fade: [0.09, 0.11, 0.14] }),
    grain: 0.13,
    vignette: 0.18,
  },
  {
    id: 'homestead',
    label: 'Homestead',
    matrix: toneMatrix({ saturation: 0.86, contrast: 0.98, tint: [1.12, 0.99, 0.76], fade: [0.14, 0.09, 0.05] }),
    grain: 0.15,
    vignette: 0.24,
  },
  {
    id: 'tintype',
    label: 'Tintype',
    matrix: toneMatrix({ saturation: 0, contrast: 1.2, tint: [1.03, 0.97, 0.87], fade: [0.06, 0.05, 0.04] }),
    grain: 0.22,
    vignette: 0.36,
  },
];
