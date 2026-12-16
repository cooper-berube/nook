/**
 * Format minutes as e.g. `4h 24m`, `27m` or `0m`.
 *
 * @param minutes - A non-negative number of minutes.
 * @returns The formatted duration.
 */
export function formatMinutes(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Format a timer reading as `M:SS` or `H:MM:SS`.
 *
 * @param ms - Elapsed milliseconds.
 * @returns The clock text.
 */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/**
 * Where the reader is in a book, for labels.
 *
 * Page 0 means no pages read yet, which reads oddly as "On page 0".
 *
 * @param currentPage - The last page the reader finished.
 * @returns "Not started yet" or "On page N".
 */
export function pageLabel(currentPage: number): string {
  return currentPage === 0 ? 'Not started yet' : `On page ${currentPage}`;
}
