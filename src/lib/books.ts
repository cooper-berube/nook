import type { Book } from './types';

/** What the reader typed when editing a book's details. */
export interface BookEditInput {
  title: string;
  author: string;
  currentPage: string;
}

/** Thrown when an edit to a book's details does not make sense. */
export class BookEditError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BookEditError';
  }
}

/**
 * Check and tidy an edit to a book's details.
 *
 * Any page from 0 up is allowed, so the reader can move a book back.
 *
 * @param input - The form fields.
 * @returns The new title, author and current page.
 * @throws BookEditError if the title is empty or the page is not a whole
 *   number of 0 or more.
 */
export function parseBookEdit(
  input: BookEditInput,
): Pick<Book, 'title' | 'author' | 'currentPage'> {
  const title = input.title.trim();
  if (!title) throw new BookEditError('Add a title.');
  const page = Number(input.currentPage);
  if (input.currentPage.trim() === '' || !Number.isInteger(page) || page < 0) {
    throw new BookEditError(
      'Enter the page you are on, or 0 if you have not started.',
    );
  }
  return {
    title,
    author: input.author.trim() || 'Unknown author',
    currentPage: page,
  };
}
