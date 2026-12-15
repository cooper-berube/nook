import { createContext, useContext } from 'react';
import type { StoredData } from '../lib/db';
import type { Book, Session, Settings } from '../lib/types';

/**
 * Everything the screens can read and do with the reader's data.
 *
 * Each action saves to the device first and resolves to false (and sets
 * `saveError`) if that failed, so screens never show unsaved changes.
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
  updateBook(book: Book): Promise<boolean>;
  /** Remove a book, stopping its timer if one is running. */
  removeBook(id: string): Promise<boolean>;
  /**
   * Save a session with the book it moved forward and, optionally, new
   * settings (to clear the timer), all at once.
   */
  addSession(
    session: Session,
    book: Book,
    settings: Settings | null,
  ): Promise<boolean>;
  updateSettings(settings: Settings): Promise<boolean>;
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
