/** Local-time date helpers. All timestamps are epoch milliseconds. */

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Key for the local calendar day containing `ts`, e.g. `2026-12-15`.
 *
 * @param ts - Epoch milliseconds.
 * @returns The day key.
 */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Start of the local day containing `ts`.
 *
 * @param ts - Epoch milliseconds.
 * @returns Midnight of that day.
 */
export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Shift a timestamp by whole calendar days (safe across DST changes).
 *
 * @param ts - Epoch milliseconds.
 * @param days - Days to add; may be negative.
 * @returns The shifted timestamp.
 */
export function addDays(ts: number, days: number): number {
  const d = new Date(ts);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/**
 * Start of the local month containing `ts`, shifted by `months`.
 *
 * @param ts - Epoch milliseconds.
 * @param months - Months to add; may be negative.
 * @returns Midnight on the first of that month.
 */
export function startOfMonth(ts: number, months = 0): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth() + months, 1).getTime();
}

/**
 * Value for an `<input type="date">` showing the day of `ts`.
 *
 * @param ts - Epoch milliseconds.
 * @returns The date as `YYYY-MM-DD`.
 */
export function toDateInputValue(ts: number): string {
  return dayKey(ts);
}

/**
 * Parse an `<input type="date">` value as local noon of that day.
 *
 * @param value - A `YYYY-MM-DD` string.
 * @returns Epoch milliseconds, or null if the value is not a date.
 */
export function fromDateInputValue(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12).getTime();
}
