import { describe, expect, it } from 'vitest';
import {
  isLightColor,
  layoutRows,
  pickSpineColor,
  SPINE_COLORS,
  spineWidth,
} from './spine';

describe('spineWidth', () => {
  it('grows with page count within limits', () => {
    expect(spineWidth(10)).toBe(20);
    expect(spineWidth(245)).toBeLessThan(spineWidth(476));
    expect(spineWidth(5000)).toBe(46);
  });
});

describe('pickSpineColor', () => {
  it('is stable and from the palette', () => {
    expect(pickSpineColor('Dune')).toBe(pickSpineColor('Dune'));
    expect(SPINE_COLORS).toContain(pickSpineColor('Dune'));
  });
});

describe('isLightColor', () => {
  it('tells light from dark', () => {
    expect(isLightColor('#e3d6bc')).toBe(true);
    expect(isLightColor('#3b2b22')).toBe(false);
  });
});

describe('layoutRows', () => {
  const w = (n: number) => n;

  it('starts with one empty row for the "+" slot', () => {
    expect(layoutRows([], w, 100, 4, 20)).toEqual([[]]);
  });

  it('wraps to a new row when full', () => {
    expect(layoutRows([40, 40, 40], w, 100, 4, 10)).toEqual([[40, 40], [40]]);
  });

  it('adds an empty row when the "+" slot does not fit', () => {
    expect(layoutRows([40, 40], w, 100, 4, 20)).toEqual([[40, 40], []]);
  });
});
