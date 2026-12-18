import { createContext, useContext } from 'react';
import type { StoredData } from '../lib/db';
import type { StopResult } from '../lib/reading-math';
import type { SessionEdit } from '../lib/sessions';
import type { Book, Session, Settings } from '../lib/types';

/** Fields of a book that can be changed after it is added. */
export type BookPatch = Partial<Omit<Book, 'id'>>;

/**
 * Everything the screens can read and do with the reader's data.
 *
 * Each action saves to the device first and resolves to false (and sets
 * `saveError`) if that failed, so screens never show unsaved changes.
 * Saves run one at a time, in the order they were asked for.
 */
export interface Library {
  ready: boolean;
  /** Set when the stored data could not be opened at all. */
  loadError: string | null;
  /** Set when the latest save failed; shown as a banner. */
  saveError: string | null;
  clearSaveError(): void;
  books: Book[];
  sessions: Session[];
  settings: Settings;
  addBook(book: Book): Promise<boolean>;
  /**
   * Change some of a book's fields. The patch is applied to the book as
   * last saved, so two quick edits (notes, then a rating) both stick.
   */
  updateBook(id: string, patch: BookPatch): Promise<boolean>;
  /** Remove a book, stopping its timer if one is running. */
  removeBook(id: string): Promise<boolean>;
  /**
   * Save a session and move its book forward (see `recordSession`), and
   * optionally clear the timer, all at once.
   */
  addSession(
    bookId: string,
    result: StopResult,
    startedAt: number,
    durationSec: number,
    clearTimer: boolean,
  ): Promise<boolean>;
  /**
   * Change the book's latest session (see `latestSession`) and move the
   * book to its new end page. Resolves to false if `sessionId` is no longer
   * the latest.
   */
  editLatestSession(
    bookId: string,
    sessionId: string,
    edit: SessionEdit,
  ): Promise<boolean>;
  /**
   * Delete the book's latest session and move the book back to where it
   * started. Resolves to false if `sessionId` is no longer the latest.
   */
  deleteLatestSession(bookId: string, sessionId: string): Promise<boolean>;
  /** Change some settings, on top of the settings as last saved. */
  updateSettings(patch: Partial<Settings>): Promise<boolean>;
  /** Replace all data with a restored backup, keeping the shelf sort. */
  replaceAll(data: StoredData): Promise<boolean>;
}

/** React context holding the `Library`; use `useLibrary` to read it. */
export const LibraryContext = createContext<Library | null>(null);

/**
 * Access the reader's books, sessions and settings.
 *
 * @returns The library.
 * @throws Error if used outside `LibraryProvider`.
 */
export function useLibrary(): Library {
  const library = useContext(LibraryContext);
  if (!library) throw new Error('useLibrary needs a LibraryProvider.');
  return library;
}
