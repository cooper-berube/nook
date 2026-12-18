/** Muted spine colours that suit the cream-and-wood theme. */
export const SPINE_COLORS = [
  '#5e7d4f',
  '#44597a',
  '#b5653f',
  '#c2a04e',
  '#8c3e2e',
  '#e3d6bc',
  '#4f8a87',
  '#3b2b22',
  '#6e4a6b',
  '#7c8c4a',
  '#6d8fb3',
  '#9a6b4f',
];

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Pick a stable spine colour for a book.
 *
 * @param seed - Any text unique-ish to the book, such as its title.
 * @returns A CSS colour.
 */
export function pickSpineColor(seed: string): string {
  return SPINE_COLORS[hash(seed) % SPINE_COLORS.length];
}

/**
 * Whether dark text is more readable than light text on a colour.
 *
 * @param hex - A `#rrggbb` colour.
 * @returns True for light backgrounds.
 */
export function isLightColor(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

/**
 * Spine width in pixels, varied per book for a natural look.
 *
 * Seeded by the title rather than the id so it does not move in step with
 * `spineHeightPercent`.
 *
 * @param seed - The book's title.
 * @returns Width between 20 and 46 pixels.
 */
export function spineWidth(seed: string): number {
  return 20 + (hash(`w:${seed}`) % 27);
}

/**
 * Spine height as a percentage of the shelf, varied per book for a
 * natural, hand-placed look.
 *
 * @param seed - The book's id.
 * @returns 76–96.
 */
export function spineHeightPercent(seed: string): number {
  return 76 + (hash(seed) % 21);
}

/**
 * Fill shelf rows left to right, leaving room for the "+" slot at the end.
 *
 * @param items - Books in shelf order.
 * @param widthOf - Width of one item.
 * @param rowWidth - Usable width of a shelf row.
 * @param gap - Space between items.
 * @param slotWidth - Width of the "+" slot.
 * @returns Rows of items; the "+" slot fits after the last row.
 */
export function layoutRows<T>(
  items: readonly T[],
  widthOf: (item: T) => number,
  rowWidth: number,
  gap: number,
  slotWidth: number,
): T[][] {
  const rows: T[][] = [[]];
  let used = 0;
  for (const item of items) {
    const w = widthOf(item);
    const row = rows[rows.length - 1];
    const needed = row.length === 0 ? w : used + gap + w;
    if (row.length > 0 && needed > rowWidth) {
      rows.push([item]);
      used = w;
    } else {
      row.push(item);
      used = needed;
    }
  }
  const last = rows[rows.length - 1];
  if (last.length > 0 && used + gap + slotWidth > rowWidth) rows.push([]);
  return rows;
}

/**
 * Length of a book lying flat in the stack, as a percentage of the stack's
 * width, varied per book so the pile looks hand-placed.
 *
 * @param seed - The book's title.
 * @returns 72–100.
 */
export function stackLengthPercent(seed: string): number {
  return 72 + (hash(`l:${seed}`) % 29);
}

/**
 * Small sideways shift of a book lying flat in the stack.
 *
 * @param seed - The book's id.
 * @returns Left offset in pixels, 0–14.
 */
export function stackOffset(seed: string): number {
  return hash(`o:${seed}`) % 15;
}
