import type { Book, Session, ShelfSort } from './types';

/** A sort the reader can pick, with the name shown for it. */
export interface ShelfSortOption {
  value: ShelfSort;
  label: string;
}

/** Every shelf sort, in the order the picker lists them. */
export const SHELF_SORTS: readonly ShelfSortOption[] = [
  { value: 'added', label: 'Date added' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'status', label: 'Reading first' },
  { value: 'pages', label: 'Pages read' },
  { value: 'time', label: 'Time read' },
  { value: 'last-read', label: 'Last read' },
  { value: 'finished', label: 'Date finished' },
  { value: 'rating', label: 'Rating' },
];

/**
 * Check that a stored value is a shelf sort this version knows.
 *
 * @param value - The value to check.
 * @returns Whether it is a shelf sort.
 */
export function isShelfSort(value: unknown): value is ShelfSort {
  return SHELF_SORTS.some((o) => o.value === value);
}

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

const UNKNOWN_AUTHOR = 'Unknown author';

/** The title as it should be alphabetized: "The Hobbit" files under H. */
function titleKey(title: string): string {
  return title.trim().replace(/^(the|an|a)\s+/i, '');
}

/**
 * The first author's last name, or null when the author is not known.
 *
 * Several authors are joined with ", ", and a reader may type
 * "Austen, Jane"; either way the name before the first comma is used.
 */
function authorKey(author: string): string | null {
  const first = author.split(',')[0].trim();
  if (!first || author.trim() === UNKNOWN_AUTHOR) return null;
  const words = first.split(/\s+/);
  return words[words.length - 1];
}

interface BookTotals {
  seconds: number;
  lastRead: number;
}

function totalsByBook(sessions: readonly Session[]): Map<string, BookTotals> {
  const totals = new Map<string, BookTotals>();
  for (const s of sessions) {
    const t = totals.get(s.bookId) ?? { seconds: 0, lastRead: 0 };
    t.seconds += s.durationSec;
    t.lastRead = Math.max(t.lastRead, s.startedAt);
    totals.set(s.bookId, t);
  }
  return totals;
}

type Key = string | number | null;

/** The value a book is sorted by, and whether bigger values come first. */
function sortKey(
  sort: ShelfSort,
  book: Book,
  totals: BookTotals | undefined,
): { key: Key; descending: boolean } {
  switch (sort) {
    case 'added':
      // Oldest first, like adding a book to the end of a real shelf.
      return { key: book.addedAt, descending: false };
    case 'title':
      return { key: null, descending: false };
    case 'author':
      return { key: authorKey(book.author), descending: false };
    case 'status':
      return { key: book.status === 'reading' ? 0 : 1, descending: false };
    case 'pages':
      return { key: book.currentPage || null, descending: true };
    case 'time':
      return { key: totals?.seconds || null, descending: true };
    case 'last-read':
      return { key: totals?.lastRead || null, descending: true };
    case 'finished':
      return { key: book.finishedAt, descending: true };
    case 'rating':
      return { key: book.rating, descending: true };
  }
}

function compareKeys(a: Key, b: Key, descending: boolean): number {
  // Books with nothing to sort by go last, whichever way the sort runs.
  if (a === null || b === null) {
    return a === b ? 0 : a === null ? 1 : -1;
  }
  const order =
    typeof a === 'string' && typeof b === 'string'
      ? collator.compare(a, b)
      : Number(a) - Number(b);
  return descending ? -order : order;
}

/**
 * Order books for the shelf.
 *
 * Ties, and books with nothing to sort by (unrated, unfinished, never read),
 * fall back to title and then id, so the order is always the same.
 *
 * @param books - The books to order; the array is not changed.
 * @param sessions - All sessions, used for time read and last read. Sessions
 *   of deleted books are ignored.
 * @param sort - How to order them.
 * @returns A new, sorted array.
 */
export function sortBooks(
  books: readonly Book[],
  sessions: readonly Session[],
  sort: ShelfSort,
): Book[] {
  const totals = totalsByBook(sessions);
  return books
    .map((book) => ({ book, ...sortKey(sort, book, totals.get(book.id)) }))
    .sort(
      (a, b) =>
        compareKeys(a.key, b.key, a.descending) ||
        collator.compare(titleKey(a.book.title), titleKey(b.book.title)) ||
        collator.compare(a.book.author, b.book.author) ||
        (a.book.id < b.book.id ? -1 : a.book.id > b.book.id ? 1 : 0),
    )
    .map((entry) => entry.book);
}
