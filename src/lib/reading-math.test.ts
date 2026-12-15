import { describe, expect, it } from 'vitest';
import {
  PageInputError,
  pagesPerHour,
  progressPercent,
  resolveStop,
} from './reading-math';

describe('resolveStop', () => {
  it('treats "on page" and "read N pages" the same way', () => {
    const a = resolveStop({ kind: 'onPage', page: 40 }, 30, 300);
    const b = resolveStop({ kind: 'readPages', pages: 10 }, 30, 300);
    expect(a).toEqual({
      startPage: 30,
      endPage: 40,
      pagesRead: 10,
      finished: false,
    });
    expect(b).toEqual(a);
  });

  it('marks the book finished on the last page', () => {
    expect(resolveStop({ kind: 'onPage', page: 300 }, 280, 300).finished).toBe(
      true,
    );
    expect(
      resolveStop({ kind: 'readPages', pages: 20 }, 280, 300).finished,
    ).toBe(true);
  });

  it('allows a session with zero pages', () => {
    expect(resolveStop({ kind: 'readPages', pages: 0 }, 5, 10).pagesRead).toBe(
      0,
    );
  });

  it.each([
    [{ kind: 'onPage', page: 20 } as const, /already on page 30/],
    [{ kind: 'onPage', page: 301 } as const, /ends on page 300/],
    [{ kind: 'readPages', pages: 271 } as const, /270 pages from where/],
    [{ kind: 'readPages', pages: -1 } as const, /whole number/],
    [{ kind: 'onPage', page: 40.5 } as const, /whole number/],
  ])('rejects %o', (input, message) => {
    expect(() => resolveStop(input, 30, 300)).toThrow(PageInputError);
    expect(() => resolveStop(input, 30, 300)).toThrow(message);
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

describe('progressPercent', () => {
  it('rounds and clamps', () => {
    expect(progressPercent(212, 476)).toBe(45);
    expect(progressPercent(500, 476)).toBe(100);
    expect(progressPercent(0, 0)).toBe(0);
  });
});
