/** What the reader says when they stop: where they are, or how far they got. */
export type StopInput =
  { kind: 'onPage'; page: number } | { kind: 'readPages'; pages: number };

/** The page range a session covered. */
export interface StopResult {
  startPage: number;
  endPage: number;
  pagesRead: number;
  /** True when the reader reached the last page. */
  finished: boolean;
}

/** Thrown when a page entry does not make sense for the book. */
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
 * @param input - The reader's entry.
 * @param currentPage - The page they were on before the session.
 * @param totalPages - The book's page count.
 * @returns The session's page range.
 * @throws PageInputError if the entry is not a whole number, goes backwards
 *   or goes past the last page.
 */
export function resolveStop(
  input: StopInput,
  currentPage: number,
  totalPages: number,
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
  if (endPage > totalPages) {
    throw new PageInputError(
      `This book ends on page ${totalPages}` +
        (input.kind === 'readPages'
          ? ` — that's ${totalPages - currentPage} pages from where you were.`
          : '.'),
    );
  }
  return {
    startPage: currentPage,
    endPage,
    pagesRead: endPage - currentPage,
    finished: endPage >= totalPages,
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

/**
 * Progress through a book as a whole percentage.
 *
 * @param currentPage - The page the reader is on.
 * @param totalPages - The book's page count.
 * @returns 0–100.
 */
export function progressPercent(
  currentPage: number,
  totalPages: number,
): number {
  if (totalPages <= 0) return 0;
  return Math.min(
    100,
    Math.max(0, Math.round((currentPage / totalPages) * 100)),
  );
}
