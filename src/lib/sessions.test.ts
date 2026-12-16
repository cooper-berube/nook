import { describe, expect, it } from 'vitest';
import { PageInputError, resolveStop } from './reading-math';
import {
  deleteLatestSession,
  editLatestSession,
  latestSession,
  recordSession,
} from './sessions';
import type { Book, Session } from './types';

const book: Book = {
  id: 'b',
  title: 'T',
  author: 'A',
  cover: null,
  coverUrl: null,
  spineColor: '#5e7d4f',
  status: 'reading',
  currentPage: 30,
  rating: null,
  notes: '',
  addedAt: 0,
  finishedAt: null,
};

describe('recordSession', () => {
  it('moves the book forward', () => {
    const r = resolveStop({ kind: 'readPages', pages: 10 }, 30);
    const out = recordSession(book, r, 1000, 600.4, 's', 2000);
    expect(out.session).toEqual({
      id: 's',
      bookId: 'b',
      startedAt: 1000,
      durationSec: 600,
      startPage: 30,
      endPage: 40,
    });
    expect(out.book.currentPage).toBe(40);
    expect(out.book.status).toBe('reading');
  });

  it('finishes the book when the reader says so', () => {
    const r = resolveStop({ kind: 'onPage', page: 100 }, 30, true);
    const out = recordSession(book, r, 1000, 60, 's', 2000);
    expect(out.book.status).toBe('finished');
    expect(out.book.finishedAt).toBe(2000);
  });
});

function session(over: Partial<Session>): Session {
  return {
    id: 's',
    bookId: 'b',
    startedAt: 1000,
    durationSec: 600,
    startPage: 20,
    endPage: 30,
    ...over,
  };
}

describe('latestSession', () => {
  it('picks the session that ends on the current page', () => {
    const older = session({ id: 'a', startPage: 0, endPage: 20 });
    const last = session({ id: 'b', startPage: 20, endPage: 30 });
    expect(latestSession(book, [last, older])).toBe(last);
  });

  it('goes by pages, not dates, so a backdated log can be latest', () => {
    const older = session({ id: 'a', startPage: 0, endPage: 20, startedAt: 9 });
    const backdated = session({ id: 'b', startedAt: 1 });
    expect(latestSession(book, [older, backdated])).toBe(backdated);
  });

  it('prefers the newest of several sessions on the same page', () => {
    const read = session({ id: 'a', startedAt: 1 });
    const empty = session({ id: 'b', startPage: 30, startedAt: 2 });
    expect(latestSession(book, [read, empty])).toBe(empty);
  });

  it('ignores other books', () => {
    expect(latestSession(book, [session({ bookId: 'x' })])).toBeNull();
  });

  it('is null when the page was set by hand', () => {
    expect(latestSession(book, [session({ endPage: 25 })])).toBeNull();
  });

  it('is null when the page was set back to an older session', () => {
    const older = session({ id: 'a', startPage: 0, endPage: 30 });
    const newer = session({ id: 'b', startPage: 30, endPage: 50 });
    expect(latestSession(book, [older, newer])).toBeNull();
  });

  it('puts a session with no pages after the one that reached its page', () => {
    const read = session({ id: 'a', startedAt: 9 });
    const empty = session({ id: 'b', startPage: 30, startedAt: 1 });
    expect(latestSession(book, [empty, read])).toBe(empty);
  });
});

describe('editLatestSession', () => {
  it('updates the session and moves the book to its new end page', () => {
    const out = editLatestSession(book, session({}), {
      startedAt: 5000,
      durationSec: 1200.6,
      endPage: 45,
    });
    expect(out.session).toEqual(
      session({ startedAt: 5000, durationSec: 1201, endPage: 45 }),
    );
    expect(out.book.currentPage).toBe(45);
  });

  it('can move the book back', () => {
    const out = editLatestSession(book, session({}), {
      startedAt: 1000,
      durationSec: 600,
      endPage: 22,
    });
    expect(out.book.currentPage).toBe(22);
  });

  it('rejects an end page before the start page', () => {
    expect(() =>
      editLatestSession(book, session({}), {
        startedAt: 1000,
        durationSec: 600,
        endPage: 19,
      }),
    ).toThrow(PageInputError);
  });

  it('rejects a page that is not a whole number', () => {
    expect(() =>
      editLatestSession(book, session({}), {
        startedAt: 1000,
        durationSec: 600,
        endPage: 25.5,
      }),
    ).toThrow(PageInputError);
  });
});

describe('deleteLatestSession', () => {
  it('moves the book back to where the session started', () => {
    expect(deleteLatestSession(book, session({})).currentPage).toBe(20);
  });
});
