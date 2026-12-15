import type { Book, CoverImage, Session, Settings } from './types';

const BACKUP_VERSION = 1;

/** A book as written to a backup file, with its cover as a data URL. */
export type BackupBook = Omit<Book, 'cover'> & { cover: string | null };

/** The contents of a backup file. */
export interface BackupFile {
  app: 'nook';
  version: number;
  exportedAt: number;
  books: BackupBook[];
  sessions: Session[];
  settings: { dailyGoalMinutes: number };
}

/** The data restored from a backup, ready to store. */
export interface RestoredData {
  books: Book[];
  sessions: Session[];
  dailyGoalMinutes: number;
}

/** Thrown when a file is not a valid nook backup. */
export class BackupFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupFormatError';
  }
}

function bytesToBase64(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < view.length; i += chunk) {
    binary += String.fromCharCode(...view.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function coverToDataUrl(cover: CoverImage | null): string | null {
  if (!cover) return null;
  return `data:${cover.type};base64,${bytesToBase64(cover.bytes)}`;
}

function dataUrlToCover(url: string): CoverImage {
  const m = /^data:(image\/[\w+.-]+);base64,([A-Za-z0-9+/=]*)$/.exec(url);
  if (!m) throw new BackupFormatError('A book cover in the file is damaged.');
  let binary: string;
  try {
    binary = atob(m[2]);
  } catch {
    throw new BackupFormatError('A book cover in the file is damaged.');
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { type: m[1], bytes: bytes.buffer };
}

/**
 * Serialize everything into one backup file.
 *
 * @param books - All books.
 * @param sessions - All sessions.
 * @param settings - Current settings; the running timer is not saved.
 * @param now - Export time.
 * @returns The file contents as JSON text.
 */
export function createBackup(
  books: readonly Book[],
  sessions: readonly Session[],
  settings: Settings,
  now: number,
): string {
  const file: BackupFile = {
    app: 'nook',
    version: BACKUP_VERSION,
    exportedAt: now,
    books: books.map((b) => ({ ...b, cover: coverToDataUrl(b.cover) })),
    sessions: [...sessions],
    settings: { dailyGoalMinutes: settings.dailyGoalMinutes },
  };
  return JSON.stringify(file);
}

type Rec = Record<string, unknown>;

function isRecord(v: unknown): v is Rec {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function fail(what: string): never {
  throw new BackupFormatError(`The backup file has an invalid ${what}.`);
}

function str(r: Rec, key: string, what: string): string {
  const v = r[key];
  if (typeof v !== 'string') fail(what);
  return v;
}

function num(r: Rec, key: string, what: string): number {
  const v = r[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) fail(what);
  return v;
}

function nullable<T>(
  r: Rec,
  key: string,
  read: (r: Rec, key: string, what: string) => T,
  what: string,
): T | null {
  return r[key] === null || r[key] === undefined ? null : read(r, key, what);
}

function parseBook(v: unknown): Book {
  if (!isRecord(v)) fail('book');
  const status = v.status;
  if (status !== 'reading' && status !== 'finished') fail('book status');
  const pages = num(v, 'pages', 'page count');
  const currentPage = num(v, 'currentPage', 'current page');
  if (pages < 1 || currentPage < 0 || currentPage > pages) fail('page count');
  const rating = nullable(v, 'rating', num, 'rating');
  if (rating !== null && (rating < 1 || rating > 5)) fail('rating');
  const cover = nullable(v, 'cover', str, 'cover');
  if (status === 'finished' && currentPage !== pages) fail('finished book');
  return {
    id: str(v, 'id', 'book id'),
    title: str(v, 'title', 'book title'),
    author: str(v, 'author', 'author'),
    pages,
    cover: cover === null ? null : dataUrlToCover(cover),
    coverUrl: nullable(v, 'coverUrl', str, 'cover link'),
    spineColor: str(v, 'spineColor', 'spine colour'),
    status,
    currentPage,
    rating,
    notes: typeof v.notes === 'string' ? v.notes : '',
    addedAt: num(v, 'addedAt', 'date'),
    finishedAt: nullable(v, 'finishedAt', num, 'date'),
  };
}

function parseSession(v: unknown): Session {
  if (!isRecord(v)) fail('session');
  const session: Session = {
    id: str(v, 'id', 'session id'),
    bookId: str(v, 'bookId', 'session'),
    startedAt: num(v, 'startedAt', 'session date'),
    durationSec: num(v, 'durationSec', 'session length'),
    startPage: num(v, 'startPage', 'session page'),
    endPage: num(v, 'endPage', 'session page'),
  };
  if (
    session.durationSec < 0 ||
    session.startPage < 0 ||
    session.endPage < session.startPage
  ) {
    fail('session');
  }
  return session;
}

function hasDuplicateIds(items: readonly { id: string }[]): boolean {
  return new Set(items.map((i) => i.id)).size !== items.length;
}

/**
 * Read and check a backup file.
 *
 * @param text - The file's contents.
 * @returns The data to restore.
 * @throws BackupFormatError if the file is not a valid nook backup.
 */
export function parseBackup(text: string): RestoredData {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupFormatError('This file is not a nook backup.');
  }
  if (!isRecord(data) || data.app !== 'nook') {
    throw new BackupFormatError('This file is not a nook backup.');
  }
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION) {
    throw new BackupFormatError(
      'This backup was made by a newer version of nook.',
    );
  }
  if (!Array.isArray(data.books) || !Array.isArray(data.sessions)) {
    fail('book list');
  }
  const goal = isRecord(data.settings) ? data.settings.dailyGoalMinutes : null;
  const books = data.books.map(parseBook);
  const sessions = data.sessions.map(parseSession);
  if (hasDuplicateIds(books) || hasDuplicateIds(sessions)) {
    throw new BackupFormatError('The backup file lists the same item twice.');
  }
  return {
    books,
    sessions,
    dailyGoalMinutes:
      typeof goal === 'number' && goal > 0 ? Math.round(goal) : 20,
  };
}
