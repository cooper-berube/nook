import { stackLengthPercent } from './spine';
import type { Book } from './types';

/** Libraries up to this size show a nightstand stack instead of a shelf. */
export const STACK_MAX_BOOKS = 5;

/**
 * Whether a library is small enough to show as a stack.
 *
 * @param count - Number of books in the library.
 * @returns True while the library fits on the nightstand.
 */
export function usesStack(count: number): boolean {
  return count <= STACK_MAX_BOOKS;
}

/**
 * How many more books the reader needs before the stack becomes a shelf.
 *
 * @param count - Number of books in the library.
 * @returns At least 0.
 */
export function booksUntilShelf(count: number): number {
  return Math.max(0, STACK_MAX_BOOKS + 1 - count);
}

/**
 * Order books from the top of the stack down: books being read on top, in
 * their given order, then finished books from shortest to longest so the
 * pile is steady. Books of equal length are ordered by id, so the stack
 * looks the same however the input is ordered.
 *
 * @param books - The books in the library.
 * @returns A new array, top of the stack first.
 */
export function stackOrder(books: readonly Book[]): Book[] {
  const reading = books.filter((b) => b.status === 'reading');
  const finished = books
    .filter((b) => b.status !== 'reading')
    .sort(
      (a, b) =>
        stackLengthPercent(a.title) - stackLengthPercent(b.title) ||
        a.id.localeCompare(b.id),
    );
  return [...reading, ...finished];
}
