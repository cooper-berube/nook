import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { Book, Session } from '../lib/types';

/**
 * The current time, refreshed on an interval and whenever the app returns
 * to the foreground.
 *
 * @param intervalMs - How often to refresh, or null to refresh only on focus.
 * @returns Epoch milliseconds.
 */
export function useNow(intervalMs: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id =
      intervalMs === null ? null : window.setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      if (id !== null) window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [intervalMs]);
  return now;
}

/**
 * Track an element's content width.
 *
 * @returns A ref to attach and the element's width (0 before layout).
 */
export function useElementWidth<T extends HTMLElement>(): [
  RefObject<T | null>,
  number,
] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/**
 * The book to suggest next: the reading book touched most recently.
 *
 * @param books - All books.
 * @param sessions - All sessions.
 * @returns The book, or null if nothing is being read.
 */
export function currentBook(
  books: readonly Book[],
  sessions: readonly Session[],
): Book | null {
  const reading = books.filter((b) => b.status === 'reading');
  if (reading.length === 0) return null;
  // A loop, not a spread: Safari caps function arguments at 65,536.
  const lastTouched = (b: Book) =>
    sessions.reduce(
      (max, s) => (s.bookId === b.id ? Math.max(max, s.startedAt) : max),
      b.addedAt,
    );
  return reading.reduce((best, b) =>
    lastTouched(b) > lastTouched(best) ? b : best,
  );
}
