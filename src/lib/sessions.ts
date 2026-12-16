import { PageInputError } from './reading-math';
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

/**
 * The book's latest session in page order. Only this session can be edited
 * or deleted, so no other session's pages ever need to change.
 *
 * Sessions are ordered by end page, then start page (a session with no
 * pages comes after the one that reached its page), then date. Pages come
 * first because a session logged by hand can be dated before ones saved
 * earlier.
 *
 * @param book - The book.
 * @param sessions - All sessions.
 * @returns The last session, or null if it does not end on the book's
 *   current page (the page was set by hand, so the history no longer leads
 *   up to it).
 */
export function latestSession(
  book: Book,
  sessions: readonly Session[],
): Session | null {
  let latest: Session | null = null;
  for (const s of sessions) {
    if (s.bookId !== book.id) continue;
    if (
      !latest ||
      s.endPage > latest.endPage ||
      (s.endPage === latest.endPage &&
        (s.startPage > latest.startPage ||
          (s.startPage === latest.startPage && s.startedAt > latest.startedAt)))
    ) {
      latest = s;
    }
  }
  return latest?.endPage === book.currentPage ? latest : null;
}

/** New values for a book's latest session. */
export interface SessionEdit {
  startedAt: number;
  durationSec: number;
  endPage: number;
}

/**
 * Change the book's latest session and move the book to its new end page.
 *
 * @param book - The book.
 * @param session - The book's latest session (see `latestSession`).
 * @param edit - The new values; the start page cannot change.
 * @returns The updated session and book.
 * @throws PageInputError if the end page is not a whole number or comes
 *   before the start page.
 */
export function editLatestSession(
  book: Book,
  session: Session,
  edit: SessionEdit,
): { session: Session; book: Book } {
  if (!Number.isInteger(edit.endPage)) {
    throw new PageInputError('Enter a whole number of pages.');
  }
  if (edit.endPage < session.startPage) {
    throw new PageInputError(
      `This session started on page ${session.startPage}.`,
    );
  }
  return {
    session: {
      ...session,
      startedAt: edit.startedAt,
      durationSec: Math.max(0, Math.round(edit.durationSec)),
      endPage: edit.endPage,
    },
    book: { ...book, currentPage: edit.endPage },
  };
}

/**
 * The book after its latest session is deleted: back where it started.
 *
 * @param book - The book.
 * @param session - The book's latest session (see `latestSession`).
 * @returns The updated book.
 */
export function deleteLatestSession(book: Book, session: Session): Book {
  return { ...book, currentPage: session.startPage };
}
