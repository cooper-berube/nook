import type { StopResult } from './reading-math';
import type { Book, Session } from './types';

/**
 * Record a session and move the book forward to where the reader stopped.
 *
 * @param book - The book that was read.
 * @param result - The page range from `resolveStop`.
 * @param startedAt - When the session began.
 * @param durationSec - Time spent reading.
 * @param id - Id for the new session.
 * @param now - Current time, used as the finish date.
 * @returns The new session and the updated book.
 */
export function recordSession(
  book: Book,
  result: StopResult,
  startedAt: number,
  durationSec: number,
  id: string,
  now: number,
): { session: Session; book: Book } {
  const finished = result.finished && book.status === 'reading';
  return {
    session: {
      id,
      bookId: book.id,
      startedAt,
      durationSec: Math.max(0, Math.round(durationSec)),
      startPage: result.startPage,
      endPage: result.endPage,
    },
    book: {
      ...book,
      currentPage: result.endPage,
      status: finished ? 'finished' : book.status,
      finishedAt: finished ? now : book.finishedAt,
    },
  };
}
