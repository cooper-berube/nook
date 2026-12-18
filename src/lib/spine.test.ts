import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  GILT,
  GILT_DARK,
  isLightColor,
  layoutRows,
  pickSpineColor,
  SPINE_COLORS,
  spineWidth,
  stackLengthPercent,
  stackOffset,
  usesDarkFoil,
} from './spine';

describe('spineWidth', () => {
  it('is stable and within limits', () => {
    expect(spineWidth('Dune')).toBe(spineWidth('Dune'));
    for (const title of ['A', 'Dune', 'The Hobbit', 'Middlemarch', '']) {
      expect(spineWidth(title)).toBeGreaterThanOrEqual(30);
      expect(spineWidth(title)).toBeLessThanOrEqual(50);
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

describe('contrastRatio', () => {
  it('matches the WCAG extremes and is symmetric', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
    expect(contrastRatio(GILT, '#44597a')).toBe(contrastRatio('#44597a', GILT));
  });
});

describe('usesDarkFoil', () => {
  it('keeps gold on dark cloth and uses dark foil on light cloth', () => {
    expect(usesDarkFoil('#3b2b22')).toBe(false);
    expect(usesDarkFoil('#44597a')).toBe(false);
    // Mustard and light blue are too close to gold for gold foil to show.
    expect(usesDarkFoil('#c2a04e')).toBe(true);
    expect(usesDarkFoil('#6d8fb3')).toBe(true);
    expect(usesDarkFoil('#e3d6bc')).toBe(true);
  });

  it('gives every spine colour foil that stands out at least 3:1', () => {
    for (const color of SPINE_COLORS) {
      const foil = usesDarkFoil(color) ? GILT_DARK : GILT;
      expect(contrastRatio(color, foil)).toBeGreaterThanOrEqual(3);
    }
  });
});
