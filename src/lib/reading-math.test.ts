import { describe, expect, it } from 'vitest';
import { PageInputError, pagesPerHour, resolveStop } from './reading-math';

describe('resolveStop', () => {
  it('treats "on page" and "read N pages" the same way', () => {
    const a = resolveStop({ kind: 'onPage', page: 40 }, 30);
    const b = resolveStop({ kind: 'readPages', pages: 10 }, 30);
    expect(a).toEqual({
      startPage: 30,
      endPage: 40,
      pagesRead: 10,
      finished: false,
    });
    expect(b).toEqual(a);
  });

  it('finishes only when the reader says so', () => {
    expect(resolveStop({ kind: 'onPage', page: 9000 }, 280).finished).toBe(
      false,
    );
    expect(
      resolveStop({ kind: 'readPages', pages: 20 }, 280, true).finished,
    ).toBe(true);
  });

  it('has no upper page limit', () => {
    expect(resolveStop({ kind: 'readPages', pages: 5000 }, 30).endPage).toBe(
      5030,
    );
  });

  it('allows a session with zero pages', () => {
    expect(resolveStop({ kind: 'readPages', pages: 0 }, 5).pagesRead).toBe(0);
  });

  it.each([
    [{ kind: 'onPage', page: 20 } as const, /already on page 30/],
    [{ kind: 'readPages', pages: -1 } as const, /whole number/],
    [{ kind: 'onPage', page: 40.5 } as const, /whole number/],
  ])('rejects %o', (input, message) => {
    expect(() => resolveStop(input, 30)).toThrow(PageInputError);
    expect(() => resolveStop(input, 30)).toThrow(message);
  });
});

describe('pagesPerHour', () => {
  it('computes pace', () => {
    expect(pagesPerHour(30, 1800)).toBe(60);
  });

  it('returns null without time', () => {
    expect(pagesPerHour(30, 0)).toBeNull();
  });
});
