export type Size = { width: number; height: number };
export type Rect = Size & { x: number; y: number };
export type Paper = Size & { ratio: string; name: string };

/** The shapes a print can have, in pixels. The short side is always 2160. New users start with the first. */
export const PAPERS: Paper[] = [
  { ratio: '3:4', name: 'Portrait 3 by 4', width: 2160, height: 2880 },
  { ratio: '4:5', name: 'Portrait 4 by 5', width: 2160, height: 2700 },
  { ratio: '1:1', name: 'Square', width: 2160, height: 2160 },
  { ratio: '2:3', name: 'Portrait 2 by 3', width: 2160, height: 3240 },
  { ratio: '9:16', name: 'Tall 9 by 16', width: 2160, height: 3840 },
  { ratio: '3:2', name: 'Landscape 3 by 2', width: 3240, height: 2160 },
  { ratio: '16:9', name: 'Wide 16 by 9', width: 3840, height: 2160 },
];
/** The shape of the photos on an Instagram profile. Other shapes are cropped to it there. */
export const PROFILE = PAPERS[0];
export const SQUARE = PAPERS[2];

/** How much to scale something so all of it fits in a box. */
export function fitScale(size: Size, box: Size): number {
  return Math.min(box.width / size.width, box.height / size.height);
}

/** How much to scale something so it fills a box, with the extra cut off. */
export function fillScale(size: Size, box: Size): number {
  return Math.max(box.width / size.width, box.height / size.height);
}

/**
 * Where to draw a photo on the paper so the whole photo is visible, centered, and at least
 * `border` (a fraction of the paper's short side, 0 to 0.5) from every edge.
 */
export function fitOnPaper(photo: Size, paper: Size, border: number): Rect {
  const edge = 2 * border * Math.min(paper.width, paper.height);
  const scale = fitScale(photo, { width: paper.width - edge, height: paper.height - edge });
  const width = Math.max(1, Math.round(photo.width * scale));
  const height = Math.max(1, Math.round(photo.height * scale));
  return { x: Math.round((paper.width - width) / 2), y: Math.round((paper.height - height) / 2), width, height };
}
