import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import * as db from '../lib/db';
import type { Book, Session, Settings } from '../lib/types';
import { DEFAULT_SETTINGS } from '../lib/types';
import { LibraryContext } from './library-context';
import type { Library } from './library-context';

const SAVE_FAILED =
  "Couldn't save that change on this phone. Please try again.";

function byAdded(books: Book[]): Book[] {
  return [...books].sort((a, b) => a.addedAt - b.addedAt);
}

/** Loads data from IndexedDB and keeps it in sync with the screens. */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let cancelled = false;
    db.loadAll().then(
      (data) => {
        if (cancelled) return;
        setBooks(byAdded(data.books));
        setSessions(data.sessions);
        setSettings(data.settings);
        setReady(true);
      },
      () => {
        if (!cancelled) {
          setLoadError(
            "Couldn't open your library on this device. Private browsing " +
              'can block storage — try reopening the app.',
          );
        }
      },
    );
    // Ask the browser not to clear our data under storage pressure.
    void navigator.storage?.persist?.();
    return () => {
      cancelled = true;
    };
  }, []);

  const library = useMemo<Library>(() => {
    const replaceBook = (book: Book) =>
      setBooks((list) => list.map((b) => (b.id === book.id ? book : b)));
    // Write first, then update the screen only if the write worked.
    const save = async (write: () => Promise<void>, apply: () => void) => {
      try {
        await write();
      } catch {
        setSaveError(SAVE_FAILED);
        return false;
      }
      apply();
      return true;
    };
    return {
      ready,
      loadError,
      saveError,
      clearSaveError: () => setSaveError(null),
      books,
      sessions,
      settings,
      addBook: (book) =>
        save(
          () => db.putBook(book),
          () => setBooks((list) => [...list, book]),
        ),
      updateBook: (book) =>
        save(
          () => db.putBook(book),
          () => replaceBook(book),
        ),
      removeBook: (id) => {
        const next =
          settings.timer?.bookId === id ? { ...settings, timer: null } : null;
        return save(
          () => db.deleteBook(id, next),
          () => {
            setBooks((list) => list.filter((b) => b.id !== id));
            if (next) setSettings(next);
          },
        );
      },
      addSession: (session, book, next) =>
        save(
          () => db.saveSession(session, book, next),
          () => {
            setSessions((list) => [...list, session]);
            replaceBook(book);
            if (next) setSettings(next);
          },
        ),
      updateSettings: (next) =>
        save(
          () => db.saveSettings(next),
          () => setSettings(next),
        ),
      replaceAll: (data) =>
        save(
          () => db.replaceAll(data),
          () => {
            setBooks(byAdded(data.books));
            setSessions(data.sessions);
            setSettings(data.settings);
          },
        ),
    };
  }, [ready, loadError, saveError, books, sessions, settings]);

  return (
    <LibraryContext.Provider value={library}>
      {children}
    </LibraryContext.Provider>
  );
}
