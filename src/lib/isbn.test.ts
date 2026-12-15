import { describe, expect, it } from 'vitest';
import { parseIsbn } from './isbn';

describe('parseIsbn', () => {
  it('accepts a book barcode', () => {
    expect(parseIsbn('9780441172719')).toBe('9780441172719');
    expect(parseIsbn('9791032305690')).toBe('9791032305690');
  });

  it('accepts ISBN-10, with dashes, spaces and an X check digit', () => {
    expect(parseIsbn('0-441-17271-7')).toBe('0441172717');
    expect(parseIsbn('0 8044 2957 x')).toBe('080442957X');
  });

  it.each([
    ['9780441172718', 'a bad check digit'],
    ['0441172718', 'a bad ISBN-10 check digit'],
    ['5012345678900', 'a non-book EAN-13'],
    ['51695', 'a price add-on'],
    ['04X1172717', 'an X in the middle'],
    ['', 'nothing'],
  ])('rejects %s (%s)', (text) => {
    expect(parseIsbn(text)).toBeNull();
  });
});
