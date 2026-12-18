import { describe, expect, it } from 'vitest';
import { releaseVelocity, shouldDismiss } from './sheet-drag';

describe('releaseVelocity', () => {
  it('is 0 without enough samples', () => {
    expect(releaseVelocity([])).toBe(0);
    expect(releaseVelocity([{ y: 10, t: 0 }])).toBe(0);
  });

  it('measures speed over the last 100 ms only', () => {
    const samples = [
      { y: 0, t: 0 },
      { y: 5, t: 500 },
      { y: 55, t: 600 },
    ];
    expect(releaseVelocity(samples)).toBe(0.5);
  });

  it('is 0 when the finger paused before letting go', () => {
    expect(
      releaseVelocity([
        { y: 0, t: 0 },
        { y: 80, t: 50 },
        { y: 80, t: 300 },
      ]),
    ).toBe(0);
  });

  it('is negative when moving up', () => {
    expect(
      releaseVelocity([
        { y: 100, t: 0 },
        { y: 60, t: 40 },
      ]),
    ).toBe(-1);
  });
});

describe('shouldDismiss', () => {
  it('stays open when not dragged down', () => {
    expect(shouldDismiss(0, 400, 2)).toBe(false);
  });

  it('closes past a quarter of the height', () => {
    expect(shouldDismiss(99, 400, 0)).toBe(false);
    expect(shouldDismiss(100, 400, 0)).toBe(true);
  });

  it('closes on a quick flick down however short', () => {
    expect(shouldDismiss(10, 400, 0.6)).toBe(true);
  });

  it('stays open on a flick back up however far', () => {
    expect(shouldDismiss(300, 400, -0.3)).toBe(false);
  });
});
