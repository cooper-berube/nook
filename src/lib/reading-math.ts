/** What the reader says when they stop: where they are, or how far they got. */
export type StopInput =
  { kind: 'onPage'; page: number } | { kind: 'readPages'; pages: number };

/** The page range a session covered. */
export interface StopResult {
  startPage: number;
  endPage: number;
  pagesRead: number;
  /** True when the reader said they finished the book. */
  finished: boolean;
}

/** Thrown when a page entry does not make sense. */
export class PageInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PageInputError';
  }
}

/**
 * Work out the page range of a session from what the reader entered.
 *
 * "I'm on page 40" and "I read 10 pages" (from page 30) both give 30 → 40.
 *
 * Books have no page count, so there is no upper limit, and finishing is
 * the reader's own choice rather than worked out from the pages.
 *
 * @param input - The reader's entry.
 * @param currentPage - The page they were on before the session.
 * @param finished - Whether the reader said they finished the book.
 * @returns The session's page range.
 * @throws PageInputError if the entry is not a whole number or goes
 *   backwards.
 */
export function resolveStop(
  input: StopInput,
  currentPage: number,
  finished = false,
): StopResult {
  const value = input.kind === 'onPage' ? input.page : input.pages;
  if (!Number.isInteger(value) || value < 0) {
    throw new PageInputError('Enter a whole number of pages.');
  }
  let endPage: number;
  if (input.kind === 'onPage') {
    if (value < currentPage) {
      throw new PageInputError(`You were already on page ${currentPage}.`);
    }
    endPage = value;
  } else {
    endPage = currentPage + value;
  }
  return {
    startPage: currentPage,
    endPage,
    pagesRead: endPage - currentPage,
    finished,
  };
}

/**
 * Reading pace in pages per hour.
 *
 * @param pages - Pages read.
 * @param durationSec - Time spent reading.
 * @returns Pages per hour, rounded, or null when no time was recorded.
 */
export function pagesPerHour(
  pages: number,
  durationSec: number,
): number | null {
  if (durationSec <= 0) return null;
  return Math.round(pages / (durationSec / 3600));
}
