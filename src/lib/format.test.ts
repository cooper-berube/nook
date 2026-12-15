import { describe, expect, it } from 'vitest';
import { formatClock, formatMinutes } from './format';

describe('format', () => {
  it('formats minutes', () => {
    expect(formatMinutes(264)).toBe('4h 24m');
    expect(formatMinutes(27.4)).toBe('27m');
    expect(formatMinutes(0)).toBe('0m');
  });

  it('formats the clock', () => {
    expect(formatClock(27 * 60_000 + 15_000)).toBe('27:15');
    expect(formatClock(3_600_000 + 5_000)).toBe('1:00:05');
    expect(formatClock(-5)).toBe('0:00');
  });
});
