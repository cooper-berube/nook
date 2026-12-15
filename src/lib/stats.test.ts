import { describe, expect, it } from 'vitest';
import {
  buildBuckets,
  lastWeekDots,
  minutesToday,
  readingStreak,
  summarize,
} from './stats';
import type { Session } from './types';

// Tuesday 15 Dec 2026, 18:00 local time.
const NOW = new Date(2026, 11, 15, 18).getTime();

function session(daysAgo: number, pages: number, minutes: number): Session {
  const d = new Date(NOW);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(9);
  return {
    id: `${daysAgo}-${pages}`,
    bookId: 'b',
    startedAt: d.getTime(),
    durationSec: minutes * 60,
    startPage: 0,
    endPage: pages,
  };
}

describe('buildBuckets', () => {
  it('makes seven daily bars ending today', () => {
    const b = buildBuckets([session(0, 11, 10), session(6, 5, 5)], 'week', NOW);
    expect(b).toHaveLength(7);
    expect(b[6].label).toBe('Today');
    expect(b[0].label).toBe('Wed');
    expect(b[6].pages).toBe(11);
    expect(b[0].pages).toBe(5);
  });

  it('drops sessions outside the period', () => {
    const b = buildBuckets([session(7, 50, 30)], 'week', NOW);
    expect(summarize(b).pages).toBe(0);
  });

  it('makes 30 days for a month and 12 months for a year', () => {
    expect(buildBuckets([], 'month', NOW)).toHaveLength(30);
    const year = buildBuckets([session(40, 20, 20)], 'year', NOW);
    expect(year).toHaveLength(12);
    expect(year[10].pages).toBe(20); // November
  });

  it('uses months, then years, for all time', () => {
    expect(buildBuckets([], 'all', NOW)).toHaveLength(6);
    const long = buildBuckets([session(365 * 3, 10, 10)], 'all', NOW);
    expect(long.map((b) => b.label)).toEqual(['2023', '2024', '2025', '2026']);
    expect(long[0].pages).toBe(10);
  });
});

describe('summarize', () => {
  it('totals pages, minutes and pace', () => {
    const s = summarize(
      buildBuckets([session(0, 30, 30), session(1, 30, 30)], 'week', NOW),
    );
    expect(s).toEqual({ pages: 60, minutes: 60, pace: 60 });
  });

  it('has no pace without time', () => {
    expect(summarize(buildBuckets([], 'week', NOW)).pace).toBeNull();
  });
});

describe('readingStreak', () => {
  it('counts back from today', () => {
    const s = [
      session(0, 1, 1),
      session(1, 1, 1),
      session(2, 1, 1),
      session(4, 1, 1),
    ];
    expect(readingStreak(s, NOW)).toBe(3);
  });

  it('stays alive when today has no reading yet', () => {
    expect(readingStreak([session(1, 1, 1), session(2, 1, 1)], NOW)).toBe(2);
  });

  it('is zero after a missed day', () => {
    expect(readingStreak([session(2, 1, 1)], NOW)).toBe(0);
  });
});

describe('daily helpers', () => {
  it('sums minutes today', () => {
    expect(
      minutesToday(
        [session(0, 1, 10), session(0, 1, 4), session(1, 1, 9)],
        NOW,
      ),
    ).toBe(14);
  });

  it('marks the last seven days', () => {
    const dots = lastWeekDots([session(0, 1, 1), session(3, 1, 1)], NOW);
    expect(dots.map((d) => d.read)).toEqual([
      false,
      false,
      false,
      true,
      false,
      false,
      true,
    ]);
    expect(dots[6]).toEqual({ letter: 'T', read: true, isToday: true });
  });
});
