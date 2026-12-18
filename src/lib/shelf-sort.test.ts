import { describe, expect, it } from 'vitest';
import { isShelfSort, SHELF_SORTS, sortBooks } from './shelf-sort';
import type { Book, Session } from './types';

function book(id: string, patch: Partial<Book> = {}): Book {
  return {
    id,
    title: id,
    author: 'Unknown author',
    cover: null,
    coverUrl: null,
    spineColor: '#000',
    status: 'reading',
    currentPage: 0,
    rating: null,
    notes: '',
    addedAt: 0,
    finishedAt: null,
    ...patch,
  };
}

function session(
  bookId: string,
  startedAt: number,
  durationSec: number,
): Session {
  return {
    id: `${bookId}-${startedAt}`,
    bookId,
    startedAt,
    durationSec,
    startPage: 0,
    endPage: 1,
  };
}

function ids(books: Book[]): string[] {
  return books.map((b) => b.id);
}

describe('sortBooks', () => {
  it('orders by date added, oldest first', () => {
    const books = [
      book('c', { addedAt: 3 }),
      book('a', { addedAt: 1 }),
      book('b', { addedAt: 2 }),
    ];
    expect(ids(sortBooks(books, [], 'added'))).toEqual(['a', 'b', 'c']);
  });

  it('orders titles A–Z, ignoring case, numbers and leading articles', () => {
    const books = [
      book('1', { title: 'The Hobbit' }),
      book('2', { title: 'an Apple' }),
      book('3', { title: 'Book 10' }),
      book('4', { title: 'Book 2' }),
      book('5', { title: 'A Zebra' }),
    ];
    expect(ids(sortBooks(books, [], 'title'))).toEqual([
      '2',
      '4',
      '3',
      '1',
      '5',
    ]);
  });

  it('orders authors by last name, unknown authors last', () => {
    const books = [
      book('1', { author: 'Unknown author' }),
      book('2', { author: 'Ursula K. Le Guin' }),
      book('3', { author: 'Jane Austen' }),
      book('4', { author: 'Octavia Butler' }),
    ];
    expect(ids(sortBooks(books, [], 'author'))).toEqual(['3', '4', '2', '1']);
  });

  it('sorts several authors, or "Last, First", by the first surname', () => {
    const books = [
      book('1', { author: 'Terry Pratchett, Neil Gaiman' }),
      book('2', { author: 'Austen, Jane' }),
      book('3', { author: 'Mary Oliver' }),
    ];
    expect(ids(sortBooks(books, [], 'author'))).toEqual(['2', '3', '1']);
  });

  it('puts books being read first, then by title', () => {
    const books = [
      book('d', { status: 'finished' }),
      book('c', { status: 'reading' }),
      book('b', { status: 'finished' }),
      book('a', { status: 'reading' }),
    ];
    expect(ids(sortBooks(books, [], 'status'))).toEqual(['a', 'c', 'b', 'd']);
  });

  it('orders by pages read, most first, unstarted books last', () => {
    const books = [
      book('a', { currentPage: 0 }),
      book('b', { currentPage: 40 }),
      book('c', { currentPage: 200 }),
    ];
    expect(ids(sortBooks(books, [], 'pages'))).toEqual(['c', 'b', 'a']);
  });

  it('orders by total time read, ignoring sessions of deleted books', () => {
    const books = [book('a'), book('b'), book('c')];
    const sessions = [
      session('a', 1, 60),
      session('b', 2, 50),
      session('b', 3, 50),
      session('gone', 4, 9999),
    ];
    expect(ids(sortBooks(books, sessions, 'time'))).toEqual(['b', 'a', 'c']);
  });

  it('orders by last read, most recent first, never-read books last', () => {
    const books = [book('a'), book('b'), book('c')];
    const sessions = [
      session('a', 100, 60),
      session('a', 300, 60),
      session('b', 200, 60),
    ];
    expect(ids(sortBooks(books, sessions, 'last-read'))).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('orders by date finished, newest first, unfinished books last', () => {
    const books = [
      book('a', { finishedAt: null }),
      book('b', { status: 'finished', finishedAt: 10 }),
      book('c', { status: 'finished', finishedAt: 20 }),
    ];
    expect(ids(sortBooks(books, [], 'finished'))).toEqual(['c', 'b', 'a']);
  });

  it('orders by rating, highest first, unrated books last', () => {
    const books = [
      book('a', { rating: null }),
      book('b', { rating: 3 }),
      book('c', { rating: 5 }),
    ];
    expect(ids(sortBooks(books, [], 'rating'))).toEqual(['c', 'b', 'a']);
  });

  it('breaks ties by title, then author, then id', () => {
    const books = [
      book('z', { title: 'Same', author: 'B B', rating: 4 }),
      book('y', { title: 'Same', author: 'A A', rating: 4 }),
      book('x', { title: 'Same', author: 'A A', rating: 4 }),
      book('w', { title: 'Earlier', rating: 4 }),
    ];
    expect(ids(sortBooks(books, [], 'rating'))).toEqual(['w', 'x', 'y', 'z']);
  });

  it('does not change the array it is given', () => {
    const books = [book('b'), book('a')];
    sortBooks(books, [], 'title');
    expect(ids(books)).toEqual(['b', 'a']);
  });
});

describe('isShelfSort', () => {
  it('accepts every listed sort and nothing else', () => {
    for (const o of SHELF_SORTS) expect(isShelfSort(o.value)).toBe(true);
    expect(isShelfSort('genre')).toBe(false);
    expect(isShelfSort(undefined)).toBe(false);
  });
});
