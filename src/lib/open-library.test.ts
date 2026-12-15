import { describe, expect, it } from 'vitest';
import { coverUrl, parseSearchResponse } from './open-library';

describe('parseSearchResponse', () => {
  it('keeps the useful fields and skips junk', () => {
    const results = parseSearchResponse({
      docs: [
        {
          key: '/works/OL1W',
          title: 'The Hobbit',
          author_name: ['J.R.R. Tolkien'],
          number_of_pages_median: 310,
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
        pages: 310,
        coverId: 42,
      },
      {
        key: '/works/OL2W',
        title: 'No details',
        author: 'Unknown author',
        pages: null,
        coverId: null,
      },
    ]);
  });

  it('handles a malformed body', () => {
    expect(parseSearchResponse(null)).toEqual([]);
    expect(parseSearchResponse({ docs: 'x' })).toEqual([]);
  });
});

describe('coverUrl', () => {
  it('builds the covers URL', () => {
    expect(coverUrl(42, 'M')).toBe(
      'https://covers.openlibrary.org/b/id/42-M.jpg',
    );
  });
});
