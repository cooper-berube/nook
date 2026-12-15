import { describe, expect, it } from 'vitest';
import { resolveStop } from './reading-math';
import { recordSession } from './sessions';
import type { Book } from './types';

const book: Book = {
  id: 'b',
  title: 'T',
  author: 'A',
  pages: 100,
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
    const r = resolveStop({ kind: 'readPages', pages: 10 }, 30, 100);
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

  it('finishes the book on the last page', () => {
    const r = resolveStop({ kind: 'onPage', page: 100 }, 30, 100);
    const out = recordSession(book, r, 1000, 60, 's', 2000);
    expect(out.book.status).toBe('finished');
    expect(out.book.finishedAt).toBe(2000);
  });
});
