import type { ActiveTimer } from './types';

/**
 * Start a running timer for a book.
 *
 * @param bookId - The book being read.
 * @param now - Current time.
 * @returns The new timer.
 */
export function startTimer(bookId: string, now: number): ActiveTimer {
  return { bookId, startedAt: now, accumulatedMs: 0, runningSince: now };
}

/**
 * Time read so far, not counting pauses.
 *
 * @param timer - The timer.
 * @param now - Current time.
 * @returns Elapsed milliseconds.
 */
export function elapsedMs(timer: ActiveTimer, now: number): number {
  const running =
    timer.runningSince === null ? 0 : Math.max(0, now - timer.runningSince);
  return timer.accumulatedMs + running;
}

/**
 * Pause a timer, banking the time read so far.
 *
 * @param timer - The timer; returned unchanged if already paused.
 * @param now - Current time.
 * @returns The paused timer.
 */
export function pauseTimer(timer: ActiveTimer, now: number): ActiveTimer {
  if (timer.runningSince === null) return timer;
  return { ...timer, accumulatedMs: elapsedMs(timer, now), runningSince: null };
}

/**
 * Resume a paused timer.
 *
 * @param timer - The timer; returned unchanged if already running.
 * @param now - Current time.
 * @returns The running timer.
 */
export function resumeTimer(timer: ActiveTimer, now: number): ActiveTimer {
  if (timer.runningSince !== null) return timer;
  return { ...timer, runningSince: now };
}
