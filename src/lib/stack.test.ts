import { describe, expect, it } from 'vitest';
import { stackLengthPercent } from './spine';
import {
  booksUntilShelf,
  STACK_MAX_BOOKS,
  stackOrder,
  usesStack,
} from './stack';
import type { Book } from './types';

function book(id: string, patch: Partial<Book> = {}): Book {
  return {
    id,
    title: id,
    author: 'Unknown author',
    cover: null,
    coverUrl: null,
    spineColor: '#000',
    status: 'finished',
    currentPage: 0,
    rating: null,
    notes: '',
    addedAt: 0,
    finishedAt: null,
    ...patch,
  };
}

describe('usesStack', () => {
  it('stacks up to the limit and shelves after it', () => {
    expect(usesStack(0)).toBe(true);
    expect(usesStack(STACK_MAX_BOOKS)).toBe(true);
    expect(usesStack(STACK_MAX_BOOKS + 1)).toBe(false);
  });
});

describe('booksUntilShelf', () => {
  it('counts down to the shelf and never goes negative', () => {
    expect(booksUntilShelf(3)).toBe(STACK_MAX_BOOKS + 1 - 3);
    expect(booksUntilShelf(STACK_MAX_BOOKS)).toBe(1);
    expect(booksUntilShelf(STACK_MAX_BOOKS + 4)).toBe(0);
  });
});

describe('stackOrder', () => {
  it('puts reading books on top, then finished books shortest first', () => {
    const books = [
      book('Dune'),
      book('Circe', { status: 'reading' }),
      book('The Hobbit'),
      book('Piranesi'),
      book('Educated', { status: 'reading' }),
    ];
    const order = stackOrder(books);
    expect(order.slice(0, 2).map((b) => b.id)).toEqual(['Circe', 'Educated']);
    const lengths = order.slice(2).map((b) => stackLengthPercent(b.title));
    expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    expect(order).toHaveLength(books.length);
  });

  it('does not change its input', () => {
    const books = [book('Dune'), book('Circe', { status: 'reading' })];
    stackOrder(books);
    expect(books.map((b) => b.id)).toEqual(['Dune', 'Circe']);
  });
});
