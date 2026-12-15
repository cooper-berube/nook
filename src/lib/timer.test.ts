import { describe, expect, it } from 'vitest';
import { elapsedMs, pauseTimer, resumeTimer, startTimer } from './timer';

describe('timer', () => {
  it('counts time since start, even across a long gap', () => {
    const t = startTimer('b', 1_000);
    // e.g. the phone was locked for an hour
    expect(elapsedMs(t, 1_000 + 3_600_000)).toBe(3_600_000);
  });

  it('does not count paused time', () => {
    let t = startTimer('b', 0);
    t = pauseTimer(t, 10_000);
    expect(elapsedMs(t, 50_000)).toBe(10_000);
    t = resumeTimer(t, 60_000);
    expect(elapsedMs(t, 65_000)).toBe(15_000);
  });

  it('ignores pausing twice or resuming while running', () => {
    const running = startTimer('b', 0);
    expect(resumeTimer(running, 5)).toBe(running);
    const paused = pauseTimer(running, 10);
    expect(pauseTimer(paused, 20)).toBe(paused);
  });

  it('never goes negative if the clock moves backwards', () => {
    expect(elapsedMs(startTimer('b', 1_000), 500)).toBe(0);
  });
});
