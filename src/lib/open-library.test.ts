import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  bookKey,
  CatalogError,
  coverUrl,
  findByIsbn,
  parseSearchResponse,
} from './open-library';

describe('parseSearchResponse', () => {
  it('keeps the useful fields and skips junk', () => {
    const results = parseSearchResponse({
      docs: [
        {
          key: '/works/OL1W',
          title: 'The Hobbit',
          author_name: ['J.R.R. Tolkien'],
          cover_i: 42,
        },
        { key: '/works/OL2W', title: 'No details' },
        { title: 'Missing key' },
        'junk',
      ],
    });
    expect(results).toEqual([
      {
        key: '/works/OL1W',
        title: 'The Hobbit',
        author: 'J.R.R. Tolkien',
        coverId: 42,
      },
      {
        key: '/works/OL2W',
        title: 'No details',
        author: 'Unknown author',
        coverId: null,
      },
    ]);
  });

  it('merges entries for the same book', () => {
    const results = parseSearchResponse({
      docs: [
        { key: '/works/A', title: 'Dune', author_name: ['Frank Herbert'] },
        {
          key: '/works/B',
          title: 'DUNE: Deluxe Edition',
          author_name: ['Frank Herbert', 'Someone Else'],
          cover_i: 7,
        },
        { key: '/works/C', title: 'Dune', author_name: ['Other Author'] },
        {
          key: '/works/D',
          title: 'Dune Messiah',
          author_name: ['Frank Herbert'],
        },
      ],
    });
    expect(results.map((r) => r.key)).toEqual([
      '/works/A',
      '/works/C',
      '/works/D',
    ]);
    // The kept entry borrows the cover of a duplicate.
    expect(results[0].coverId).toBe(7);
  });

  it('keeps books in a series apart', () => {
    const results = parseSearchResponse({
      docs: [
        {
          key: '/works/A',
          title: 'Star Wars: Heir to the Empire',
          author_name: ['Timothy Zahn'],
        },
        {
          key: '/works/B',
          title: 'Star Wars: Dark Force Rising',
          author_name: ['Timothy Zahn'],
        },
        {
          key: '/works/C',
          title: 'Star Wars (Heir to the Empire)',
          author_name: ['Timothy Zahn'],
        },
      ],
    });
    // C differs from A only in punctuation, so it is the same book.
    expect(results.map((r) => r.key)).toEqual(['/works/A', '/works/B']);
  });

  it('keeps entries apart when nothing is left of the title', () => {
    const results = parseSearchResponse({
      docs: [
        { key: '/works/A', title: '!!!' },
        { key: '/works/B', title: '???' },
      ],
    });
    expect(results).toHaveLength(2);
  });

  it('shows at most 12 results', () => {
    const docs = Array.from({ length: 30 }, (_, i) => ({
      key: `/works/${i}`,
      title: `Book ${i}`,
    }));
    expect(parseSearchResponse({ docs })).toHaveLength(12);
  });

  it('handles a malformed body', () => {
    expect(parseSearchResponse(null)).toEqual([]);
    expect(parseSearchResponse({ docs: 'x' })).toEqual([]);
  });
});

describe('bookKey', () => {
  it('ignores case, accents and punctuation', () => {
    expect(bookKey('Les Misérables', 'Victor Hugo')).toBe(
      bookKey('les miserables', 'VICTOR  HUGO'),
    );
    expect(bookKey("The Hitchhiker's Guide", 'Douglas Adams')).toBe(
      bookKey('The Hitchhikers Guide', 'Douglas Adams.'),
    );
  });

  it('keeps non-Latin titles apart', () => {
    expect(bookKey('Война и мир', 'Лев Толстой')).not.toBe(
      bookKey('Анна Каренина', 'Лев Толстой'),
    );
    expect(bookKey('ノルウェイの森', '村上春樹')).not.toBe(
      bookKey('海辺のカフカ', '村上春樹'),
    );
  });

  it('tells apart different books and authors', () => {
    expect(bookKey('Dune', 'Frank Herbert')).not.toBe(
      bookKey('Dune Messiah', 'Frank Herbert'),
    );
    expect(bookKey('Dune', 'Frank Herbert')).not.toBe(bookKey('Dune', ''));
  });
});

describe('findByIsbn', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks the catalog for the ISBN and returns the book', async () => {
    const fetch = vi.fn(async () =>
      Response.json({
        docs: [{ key: '/works/OL1W', title: 'Dune', author_name: ['F. H.'] }],
      }),
    );
    vi.stubGlobal('fetch', fetch);
    const book = await findByIsbn(
      '9780441172719',
      new AbortController().signal,
    );
    expect(book?.title).toBe('Dune');
    expect(String(fetch.mock.calls[0])).toContain('q=isbn%3A9780441172719');
  });

  it('returns null for an unknown ISBN', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ docs: [] }));
    expect(
      await findByIsbn('9780441172719', new AbortController().signal),
    ).toBeNull();
  });

  it('throws CatalogError when the catalog fails', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 500 }));
    await expect(
      findByIsbn('9780441172719', new AbortController().signal),
    ).rejects.toThrow(CatalogError);
  });
});

describe('coverUrl', () => {
  it('builds the covers URL', () => {
    expect(coverUrl(42, 'M')).toBe(
      'https://covers.openlibrary.org/b/id/42-M.jpg',
    );
  });
});
