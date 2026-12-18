import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as db from '../lib/db';
import { newId } from '../lib/id';
import { createSaveQueue } from '../lib/save-queue';
import * as sessionMath from '../lib/sessions';
import type { Book, Session, Settings } from '../lib/types';
import { DEFAULT_SETTINGS } from '../lib/types';
import { LibraryContext } from './library-context';
import type { Library } from './library-context';

const SAVE_FAILED =
  "Couldn't save that change on this phone. Please try again.";
const SESSION_GONE =
  "That session can't be changed any more. Close the book and try again.";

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
  // Copies of the data that change as soon as a save works, so the next
  // queued save builds on it without waiting for a render.
  const booksRef = useRef<Book[]>([]);
  const sessionsRef = useRef<Session[]>([]);
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);
  const [enqueue] = useState(() =>
    createSaveQueue(() => setSaveError(SAVE_FAILED)),
  );

  useEffect(() => {
    let cancelled = false;
    db.loadAll().then(
      (data) => {
        if (cancelled) return;
        booksRef.current = byAdded(data.books);
        sessionsRef.current = data.sessions;
        settingsRef.current = data.settings;
        setBooks(booksRef.current);
        setSessions(sessionsRef.current);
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
    const changeBooks = (change: (list: Book[]) => Book[]) => {
      booksRef.current = change(booksRef.current);
      setBooks(booksRef.current);
    };
    const changeSessions = (change: (list: Session[]) => Session[]) => {
      sessionsRef.current = change(sessionsRef.current);
      setSessions(sessionsRef.current);
    };
    const changeSettings = (next: Settings) => {
      settingsRef.current = next;
      setSettings(next);
    };
    const replaceBook = (book: Book) =>
      changeBooks((list) => list.map((b) => (b.id === book.id ? book : b)));
    // Write first, then update the screen only if the write worked.
    const attempt = async (write: () => Promise<void>, apply: () => void) => {
      try {
        await write();
      } catch {
        setSaveError(SAVE_FAILED);
        return false;
      }
      apply();
      return true;
    };
    const save = (write: () => Promise<void>, apply: () => void) =>
      enqueue(() => attempt(write, apply));
    // The book and its latest session as last saved, for session edits,
    // if that is still the session the reader was looking at.
    const latest = (bookId: string, sessionId: string) => {
      const book = booksRef.current.find((b) => b.id === bookId);
      const session =
        book && sessionMath.latestSession(book, sessionsRef.current);
      if (book && session?.id === sessionId) return { book, session };
      setSaveError(SESSION_GONE);
      return null;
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
          () => changeBooks((list) => [...list, book]),
        ),
      updateBook: (id, patch) =>
        enqueue(async () => {
          const book = booksRef.current.find((b) => b.id === id);
          if (!book) return false;
          const next = { ...book, ...patch };
          return attempt(
            () => db.putBook(next),
            () => replaceBook(next),
          );
        }),
      removeBook: (id) =>
        enqueue(async () => {
          const current = settingsRef.current;
          const next =
            current.timer?.bookId === id ? { ...current, timer: null } : null;
          return attempt(
            () => db.deleteBook(id, next),
            () => {
              changeBooks((list) => list.filter((b) => b.id !== id));
              if (next) changeSettings(next);
            },
          );
        }),
      addSession: (bookId, result, startedAt, durationSec, clearTimer) =>
        enqueue(async () => {
          const book = booksRef.current.find((b) => b.id === bookId);
          if (!book) {
            setSaveError(SAVE_FAILED);
            return false;
          }
          const out = sessionMath.recordSession(
            book,
            result,
            startedAt,
            durationSec,
            newId(),
            Date.now(),
          );
          const next = clearTimer
            ? { ...settingsRef.current, timer: null }
            : null;
          return attempt(
            () => db.saveSession(out.session, out.book, next),
            () => {
              changeSessions((list) => [...list, out.session]);
              replaceBook(out.book);
              if (next) changeSettings(next);
            },
          );
        }),
      editLatestSession: (bookId, sessionId, edit) =>
        enqueue(async () => {
          const found = latest(bookId, sessionId);
          if (!found) return false;
          let out: { session: Session; book: Book };
          try {
            out = sessionMath.editLatestSession(
              found.book,
              found.session,
              edit,
            );
          } catch {
            // The form checks the same rules, so this means it was misused.
            setSaveError(SAVE_FAILED);
            return false;
          }
          return attempt(
            () => db.saveSession(out.session, out.book, null),
            () => {
              changeSessions((list) =>
                list.map((s) => (s.id === out.session.id ? out.session : s)),
              );
              replaceBook(out.book);
            },
          );
        }),
      deleteLatestSession: (bookId, sessionId) =>
        enqueue(async () => {
          const found = latest(bookId, sessionId);
          if (!found) return false;
          const { session } = found;
          const book = sessionMath.deleteLatestSession(found.book, session);
          return attempt(
            () => db.deleteSession(session.id, book),
            () => {
              changeSessions((list) => list.filter((s) => s.id !== session.id));
              replaceBook(book);
            },
          );
        }),
      updateSettings: (patch) =>
        enqueue(async () => {
          const next = { ...settingsRef.current, ...patch };
          return attempt(
            () => db.saveSettings(next),
            () => changeSettings(next),
          );
        }),
      replaceAll: (data) =>
        enqueue(async () => {
          // The shelf sort is how this phone shows the shelf, not library
          // data, so a restore keeps it. Read it here, after earlier queued
          // saves, so a sort change still being saved is not lost.
          const settings = {
            ...data.settings,
            shelfSort: settingsRef.current.shelfSort,
          };
          return attempt(
            () => db.replaceAll({ ...data, settings }),
            () => {
              changeBooks(() => byAdded(data.books));
              changeSessions(() => data.sessions);
              changeSettings(settings);
            },
          );
        }),
    };
  }, [ready, loadError, saveError, books, sessions, settings, enqueue]);

  return (
    <LibraryContext.Provider value={library}>
      {children}
    </LibraryContext.Provider>
  );
}
