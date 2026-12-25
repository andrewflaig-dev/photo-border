import { isColor } from './color.ts';
import { type Film, FILMS } from './films.ts';
import { type Paper, PAPERS } from './geometry.ts';

export const NARROWEST_BORDER = 0.01;
export const WIDEST_BORDER = 0.3;
const USUAL_BORDER = 0.03;

export const COLORS = [
  { label: 'White', value: '#ffffff' },
  { label: 'Cream', value: '#f4ecd8' },
  { label: 'Black', value: '#000000' },
];

export type Settings = {
  /** Its width, as a fraction of the paper's short side. */
  border: number;
  /** Six lowercase digits, like #f4ecd8. */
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
  return {
    border: typeof saved.border === 'number' && saved.border >= NARROWEST_BORDER && saved.border <= WIDEST_BORDER ? saved.border : USUAL_BORDER,
    color: isColor(saved.color) ? saved.color : COLORS[0].value,
    paper: PAPERS.find(({ ratio }) => ratio === saved.paper) ?? PAPERS[0],
    film: FILMS.find(({ name }) => name === saved.film) ?? null,
    keepDate: saved.keepDate !== false,
  };
}
