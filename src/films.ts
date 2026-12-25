type RGB = [number, number, number];

/** Settings for the color shader in drawPrint.ts, applied in this order. */
export type Film = {
  /** Also the name people see. Edit it here to rename a filter. */
  name: string;
  /** How much each output channel takes from red, green and blue. Each row adds up to 1, so grays stay gray. */
  dyes: [RGB, RGB, RGB];
  /** Below 1 brightens a channel's midtones, above 1 darkens them. */
  gamma: RGB;
  /** 0 is unchanged, 1 is very punchy. */
  contrast: number;
  /** What pure black and pure white turn into. */
  black: RGB;
  white: RGB;
  /** Strength of the grain, 0 to 1. */
  grain: number;
};

/**
 * Builds dyes from a saturation amount plus small leaks between colors.
 * For example, a red row of [0, 0.1, -0.1] pushes greens toward yellow and blues toward cyan.
 */
export function dyes(saturation: number, leaks: [RGB, RGB, RGB]): [RGB, RGB, RGB] {
  const gray = [0.2126, 0.7152, 0.0722];
  const row = (r: number) => gray.map((g, c) => g * (1 - saturation) + (r === c ? saturation : 0) + leaks[r][c]) as RGB;
  return [row(0), row(1), row(2)];
}

const monochrome = (mix: RGB): [RGB, RGB, RGB] => [mix, mix, mix];

// Inspired by classic photo films and tuned by eye. Keep film brand names out of here, they are trademarks.
export const FILMS: Film[] = [
  {
    // Warm and golden, fine grain.
    name: 'Honey',
    dyes: dyes(1.05, [[0, 0.1, -0.1], [0.03, 0, -0.03], [0, 0.04, -0.04]]),
    gamma: [0.88, 0.97, 1.14],
    contrast: 0.2,
    black: [0.06, 0.04, 0.025],
    white: [1, 0.98, 0.89],
    grain: 0.45,
  },
  {
    // Punchier and more neutral than Honey, with stronger blues and greens.
    name: 'Blue Ridge',
    dyes: dyes(1.24, [[0, 0.05, -0.05], [0, 0, 0], [0, -0.04, 0.04]]),
    gamma: [0.94, 0.97, 1.01],
    contrast: 0.38,
    black: [0.03, 0.03, 0.04],
    white: [1, 0.99, 0.96],
    grain: 0.6,
  },
  {
    // Soft contrast and pastel color.
    name: 'Morning Mist',
    dyes: dyes(0.82, [[0, 0.06, -0.06], [0.03, 0, -0.03], [0, 0.04, -0.04]]),
    gamma: [0.82, 0.86, 0.92],
    contrast: 0.05,
    black: [0.07, 0.06, 0.055],
    white: [1, 0.985, 0.95],
    grain: 0.42,
  },
  {
    // The most saturated and the finest grain, strong in the reds.
    name: 'Red Maple',
    dyes: dyes(1.4, [[0.06, -0.03, -0.03], [0, 0, 0], [0, 0, 0]]),
    gamma: [0.95, 1, 1],
    contrast: 0.4,
    black: [0.01, 0.01, 0.02],
    white: [1, 1, 0.99],
    grain: 0.18,
  },
  {
    // Slide film: punchy contrast, deep shadows, darker reds and blues that lean cyan.
    name: 'Hollow',
    dyes: dyes(1.02, [[0, 0.02, -0.02], [-0.06, 0, 0.06], [-0.04, 0.04, 0]]),
    gamma: [1.02, 1.08, 1.12],
    contrast: 0.6,
    black: [0.02, 0.012, 0.015],
    white: [1, 0.98, 0.94],
    grain: 0.22,
  },
  {
    // Cooler, with green in the shadows.
    name: 'Fern',
    dyes: dyes(1.08, [[0, -0.05, 0.05], [0, 0.05, -0.05], [0, 0.05, -0.05]]),
    gamma: [1.08, 0.94, 0.96],
    contrast: 0.28,
    black: [0.02, 0.05, 0.045],
    white: [0.98, 1, 0.97],
    grain: 0.6,
  },
  {
    // Black and white, gritty.
    name: 'Coal',
    dyes: monochrome([0.32, 0.55, 0.13]),
    gamma: [1, 1, 1],
    contrast: 0.5,
    black: [0.03, 0.03, 0.03],
    white: [0.98, 0.98, 0.97],
    grain: 0.9,
  },
];
