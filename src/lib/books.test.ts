import { describe, expect, it } from 'vitest';
import { BookEditError, parseBookEdit } from './books';

describe('parseBookEdit', () => {
  it('trims the text and reads the page', () => {
    expect(
      parseBookEdit({ title: ' Dune ', author: ' F. H. ', currentPage: '12' }),
    ).toEqual({ title: 'Dune', author: 'F. H.', currentPage: 12 });
  });

  it('fills in a missing author', () => {
    expect(
      parseBookEdit({ title: 'Dune', author: ' ', currentPage: '0' }).author,
    ).toBe('Unknown author');
  });

  it('needs a title', () => {
    expect(() =>
      parseBookEdit({ title: ' ', author: 'A', currentPage: '0' }),
    ).toThrow(BookEditError);
  });

  it.each(['', '-1', '2.5', 'x'])('rejects the page %j', (page) => {
    expect(() =>
      parseBookEdit({ title: 'T', author: 'A', currentPage: page }),
    ).toThrow(BookEditError);
  });
});
