import { type Film, FILMS } from './films.ts';
import { type Paper, PAPERS } from './geometry.ts';

export const BORDERS = [
  { label: 'Thin', value: 0.03 },
  { label: 'Medium', value: 0.07 },
  { label: 'Thick', value: 0.12 },
];
export const NARROWEST_BORDER = 0.01;
export const WIDEST_BORDER = 0.3;

export const COLORS = [
  { label: 'White', value: '#ffffff' },
  { label: 'Cream', value: '#f4ecd8' },
  { label: 'Black', value: '#000000' },
];

export type Settings = {
  preset: number;
  /** The slider keeps its place when you switch to Thin, Medium or Thick and back. */
  custom: number | null;
  customOn: boolean;
  color: string;
  paper: Paper;
  film: Film | null;
  /** Copies keep the date the photo was taken. Otherwise they count as new. */
  keepDate: boolean;
};

export const saveSettings = ({ paper, film, ...rest }: Settings): string => JSON.stringify({ ...rest, paper: paper.ratio, film: film?.name });

/** Reads saved settings. Anything missing, broken or no longer offered goes back to the default. */
export function readSettings(text: string): Settings {
  let saved: Record<string, unknown> = {};
  try {
    saved = Object(JSON.parse(text));
  } catch {}
  const custom = typeof saved.custom === 'number' && saved.custom >= NARROWEST_BORDER && saved.custom <= WIDEST_BORDER ? saved.custom : null;
  return {
    preset: (BORDERS.find(({ value }) => value === saved.preset) ?? BORDERS[0]).value,
    custom,
    customOn: saved.customOn === true && custom !== null,
    color: (COLORS.find(({ value }) => value === saved.color) ?? COLORS[0]).value,
    paper: PAPERS.find(({ ratio }) => ratio === saved.paper) ?? PAPERS[0],
    film: FILMS.find(({ name }) => name === saved.film) ?? null,
    keepDate: saved.keepDate !== false,
  };
}
