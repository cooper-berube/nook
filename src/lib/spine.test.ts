import { describe, expect, it } from 'vitest';
import {
  isLightColor,
  layoutRows,
  pickSpineColor,
  SPINE_COLORS,
  spineWidth,
  stackLengthPercent,
  stackOffset,
} from './spine';

describe('spineWidth', () => {
  it('is stable and within limits', () => {
    expect(spineWidth('Dune')).toBe(spineWidth('Dune'));
    for (const title of ['A', 'Dune', 'The Hobbit', 'Middlemarch', '']) {
      expect(spineWidth(title)).toBeGreaterThanOrEqual(20);
      expect(spineWidth(title)).toBeLessThanOrEqual(46);
    }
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

describe('stackLengthPercent', () => {
  it('is stable and within limits', () => {
    expect(stackLengthPercent('Dune')).toBe(stackLengthPercent('Dune'));
    for (const title of ['A', 'Dune', 'The Hobbit', 'Middlemarch', '']) {
      expect(stackLengthPercent(title)).toBeGreaterThanOrEqual(72);
      expect(stackLengthPercent(title)).toBeLessThanOrEqual(100);
    }
  });
});

describe('stackOffset', () => {
  it('is stable and within limits', () => {
    expect(stackOffset('id-1')).toBe(stackOffset('id-1'));
    for (const id of ['a', 'b', 'id-1', 'id-2', '']) {
      expect(stackOffset(id)).toBeGreaterThanOrEqual(0);
      expect(stackOffset(id)).toBeLessThanOrEqual(14);
    }
  });
});
