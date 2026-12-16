import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';
import type { Book, Session, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';

interface NookSchema extends DBSchema {
  books: { key: string; value: Book };
  sessions: { key: string; value: Session };
  meta: { key: string; value: Settings };
}

type Db = IDBPDatabase<NookSchema>;

const SETTINGS_KEY = 'settings';

let dbPromise: Promise<Db> | null = null;

function db(): Promise<Db> {
  if (!dbPromise) {
    const opening = openDB<NookSchema>('nook', 1, {
      upgrade(database) {
        database.createObjectStore('books', { keyPath: 'id' });
        database.createObjectStore('sessions', { keyPath: 'id' });
        database.createObjectStore('meta');
      },
      // iOS can drop the connection while the app is in the background;
      // forget it so the next call opens a fresh one.
      terminated() {
        dbPromise = null;
      },
    });
    opening.catch(() => {
      if (dbPromise === opening) dbPromise = null;
    });
    dbPromise = opening;
  }
  return dbPromise;
}

/**
 * Run a database operation, reopening the connection and trying once more
 * if the first attempt fails (e.g. the connection was lost).
 */
async function withDb<T>(op: (d: Db) => Promise<T>): Promise<T> {
  try {
    return await op(await db());
  } catch {
    dbPromise = null;
    return op(await db());
  }
}

/** Everything stored on the device. */
export interface StoredData {
  books: Book[];
  sessions: Session[];
  settings: Settings;
}

/**
 * Load all stored data.
 *
 * @returns Books, sessions and settings.
 */
export function loadAll(): Promise<StoredData> {
  return withDb(async (d) => {
    const [books, sessions, settings] = await Promise.all([
      d.getAll('books'),
      d.getAll('sessions'),
      d.get('meta', SETTINGS_KEY),
    ]);
    return { books, sessions, settings: { ...DEFAULT_SETTINGS, ...settings } };
  });
}

/**
 * Insert or update a book.
 *
 * @param book - The book.
 */
export async function putBook(book: Book): Promise<void> {
  await withDb((d) => d.put('books', book));
}

/**
 * Delete a book, and save settings in the same transaction (used to clear
 * a timer running for it). Its sessions are kept so stats keep the history.
 *
 * @param id - The book's id.
 * @param settings - New settings to save, or null to leave them alone.
 */
export async function deleteBook(
  id: string,
  settings: Settings | null,
): Promise<void> {
  await withDb(async (d) => {
    const tx = d.transaction(['books', 'meta'], 'readwrite');
    await Promise.all([
      tx.objectStore('books').delete(id),
      settings && tx.objectStore('meta').put(settings, SETTINGS_KEY),
      tx.done,
    ]);
  });
}

/**
 * Save a session, the book it moved forward and, optionally, settings (to
 * clear the timer), all in one transaction so a stop is never half saved.
 *
 * @param session - The new session.
 * @param book - The updated book.
 * @param settings - New settings to save, or null to leave them alone.
 */
export async function saveSession(
  session: Session,
  book: Book,
  settings: Settings | null,
): Promise<void> {
  await withDb(async (d) => {
    const tx = d.transaction(['sessions', 'books', 'meta'], 'readwrite');
    await Promise.all([
      tx.objectStore('sessions').put(session),
      tx.objectStore('books').put(book),
      settings && tx.objectStore('meta').put(settings, SETTINGS_KEY),
      tx.done,
    ]);
  });
}

/**
 * Delete a session and save the book it moved back, in one transaction.
 *
 * @param id - The session's id.
 * @param book - The updated book.
 */
export async function deleteSession(id: string, book: Book): Promise<void> {
  await withDb(async (d) => {
    const tx = d.transaction(['sessions', 'books'], 'readwrite');
    await Promise.all([
      tx.objectStore('sessions').delete(id),
      tx.objectStore('books').put(book),
      tx.done,
    ]);
  });
}

/**
 * Save settings, including the running timer.
 *
 * @param settings - The settings.
 */
export async function saveSettings(settings: Settings): Promise<void> {
  await withDb((d) => d.put('meta', settings, SETTINGS_KEY));
}

/**
 * Replace all data at once (used when importing a backup).
 *
 * @param data - The new data.
 */
export async function replaceAll(data: StoredData): Promise<void> {
  await withDb(async (d) => {
    const tx = d.transaction(['books', 'sessions', 'meta'], 'readwrite');
    const books = tx.objectStore('books');
    const sessions = tx.objectStore('sessions');
    await Promise.all([books.clear(), sessions.clear()]);
    await Promise.all([
      ...data.books.map((b) => books.put(b)),
      ...data.sessions.map((s) => sessions.put(s)),
      tx.objectStore('meta').put(data.settings, SETTINGS_KEY),
      tx.done,
    ]);
  });
}
