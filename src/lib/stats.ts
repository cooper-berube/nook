import * as dates from './dates';
import type { Session } from './types';

/** A stats time range. */
export type Period = 'week' | 'month' | 'year' | 'all';

/** What the chart measures. */
export type Metric = 'pages' | 'minutes';

/** One bar of the chart. */
export interface Bucket {
  /** Short axis label, e.g. `Mon`, `12` or `Jan`. */
  label: string;
  /** Longer label for the selected bar, e.g. `Mon 14 Dec`. */
  title: string;
  /** Whether to print the axis label (dense charts skip some). */
  showLabel: boolean;
  start: number;
  end: number;
  pages: number;
  minutes: number;
}

/** Totals for a period. */
export interface Summary {
  pages: number;
  minutes: number;
  /** Pages per hour, or null when no time was recorded. */
  pace: number | null;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function sessionPages(s: Session): number {
  return Math.max(0, s.endPage - s.startPage);
}

function dayBuckets(now: number, count: number): Bucket[] {
  const today = dates.startOfDay(now);
  const buckets: Bucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const start = dates.addDays(today, -i);
    const d = new Date(start);
    const isToday = i === 0;
    const label =
      count <= 7
        ? isToday
          ? 'Today'
          : WEEKDAYS[d.getDay()]
        : String(d.getDate());
    buckets.push({
      label,
      title: isToday
        ? 'Today'
        : `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`,
      showLabel: count <= 7 || i % 5 === 0,
      start,
      end: dates.addDays(start, 1),
      pages: 0,
      minutes: 0,
    });
  }
  return buckets;
}

function monthBuckets(now: number, count: number): Bucket[] {
  const buckets: Bucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const start = dates.startOfMonth(now, -i);
    const d = new Date(start);
    buckets.push({
      label: MONTHS[d.getMonth()].charAt(0),
      title: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`,
      showLabel: count <= 12 || d.getMonth() % 3 === 0,
      start,
      end: dates.startOfMonth(now, -i + 1),
      pages: 0,
      minutes: 0,
    });
  }
  return buckets;
}

function yearBuckets(firstYear: number, lastYear: number): Bucket[] {
  const buckets: Bucket[] = [];
  for (let y = firstYear; y <= lastYear; y++) {
    buckets.push({
      label: String(y),
      title: String(y),
      showLabel: true,
      start: new Date(y, 0, 1).getTime(),
      end: new Date(y + 1, 0, 1).getTime(),
      pages: 0,
      minutes: 0,
    });
  }
  return buckets;
}

function emptyBuckets(
  sessions: readonly Session[],
  period: Period,
  now: number,
): Bucket[] {
  switch (period) {
    case 'week':
      return dayBuckets(now, 7);
    case 'month':
      return dayBuckets(now, 30);
    case 'year':
      return monthBuckets(now, 12);
    case 'all': {
      // A loop, not a spread: Safari caps function arguments at 65,536.
      const first = sessions.reduce(
        (min, s) => Math.min(min, s.startedAt),
        now,
      );
      const f = new Date(first);
      const n = new Date(now);
      const months =
        (n.getFullYear() - f.getFullYear()) * 12 +
        (n.getMonth() - f.getMonth()) +
        1;
      // Up to two years reads best month by month; beyond that, by year.
      return months <= 24
        ? monthBuckets(now, Math.max(months, 6))
        : yearBuckets(f.getFullYear(), n.getFullYear());
    }
  }
}

/**
 * Group sessions into chart bars for a period ending now.
 *
 * Week has 7 daily bars, Month 30 daily bars, Year 12 monthly bars, and
 * All time has monthly bars (up to two years) or yearly bars.
 *
 * @param sessions - All sessions.
 * @param period - The time range.
 * @param now - Current time.
 * @returns The bars, oldest first.
 */
export function buildBuckets(
  sessions: readonly Session[],
  period: Period,
  now: number,
): Bucket[] {
  const buckets = emptyBuckets(sessions, period, now);
  for (const s of sessions) {
    const b = buckets.find(
      (x) => s.startedAt >= x.start && s.startedAt < x.end,
    );
    if (!b) continue;
    b.pages += sessionPages(s);
    b.minutes += s.durationSec / 60;
  }
  return buckets;
}

/**
 * Total pages, time and pace across some bars.
 *
 * @param buckets - Bars from `buildBuckets`.
 * @returns The totals.
 */
export function summarize(buckets: readonly Bucket[]): Summary {
  const pages = buckets.reduce((n, b) => n + b.pages, 0);
  const minutes = buckets.reduce((n, b) => n + b.minutes, 0);
  return {
    pages,
    minutes,
    pace: minutes > 0 ? Math.round(pages / (minutes / 60)) : null,
  };
}

function readDays(sessions: readonly Session[]): Set<string> {
  return new Set(
    sessions
      .filter((s) => s.durationSec > 0 || sessionPages(s) > 0)
      .map((s) => dates.dayKey(s.startedAt)),
  );
}

/**
 * Count consecutive days with reading, ending today.
 *
 * A streak stays alive until the end of today: if nothing has been read
 * yet today, counting starts from yesterday.
 *
 * @param sessions - All sessions.
 * @param now - Current time.
 * @returns The streak length in days.
 */
export function readingStreak(
  sessions: readonly Session[],
  now: number,
): number {
  const days = readDays(sessions);
  let day = dates.startOfDay(now);
  if (!days.has(dates.dayKey(day))) day = dates.addDays(day, -1);
  let streak = 0;
  while (days.has(dates.dayKey(day))) {
    streak++;
    day = dates.addDays(day, -1);
  }
  return streak;
}

/**
 * Minutes read on the day containing `now`.
 *
 * @param sessions - All sessions.
 * @param now - Current time.
 * @returns Minutes read that day.
 */
export function minutesToday(
  sessions: readonly Session[],
  now: number,
): number {
  const key = dates.dayKey(now);
  return sessions
    .filter((s) => dates.dayKey(s.startedAt) === key)
    .reduce((n, s) => n + s.durationSec / 60, 0);
}

/** One dot in the "last 7 days" row. */
export interface DayDot {
  letter: string;
  read: boolean;
  isToday: boolean;
}

/**
 * Which of the last seven days had reading.
 *
 * @param sessions - All sessions.
 * @param now - Current time.
 * @returns Seven dots, oldest first.
 */
export function lastWeekDots(
  sessions: readonly Session[],
  now: number,
): DayDot[] {
  const days = readDays(sessions);
  const today = dates.startOfDay(now);
  const dots: DayDot[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = dates.addDays(today, -i);
    dots.push({
      letter: WEEKDAYS[new Date(day).getDay()].charAt(0),
      read: days.has(dates.dayKey(day)),
      isToday: i === 0,
    });
  }
  return dots;
}
