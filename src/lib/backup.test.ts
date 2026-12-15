import { describe, expect, it } from 'vitest';
import { BackupFormatError, createBackup, parseBackup } from './backup';
import type { Book, Session } from './types';
import { DEFAULT_SETTINGS } from './types';

const book: Book = {
  id: 'b1',
  title: 'Dune',
  author: 'Frank Herbert',
  cover: { type: 'image/jpeg', bytes: new Uint8Array([1, 2, 3, 250]).buffer },
  coverUrl: null,
  spineColor: '#8c3e2e',
  status: 'reading',
  currentPage: 100,
  rating: null,
  notes: 'Spice!',
  addedAt: 1,
  finishedAt: null,
};

const session: Session = {
  id: 's1',
  bookId: 'b1',
  startedAt: 2,
  durationSec: 600,
  startPage: 80,
  endPage: 100,
};

describe('backup', () => {
  it('round-trips books, covers, sessions and the goal', () => {
    const text = createBackup(
      [book],
      [session],
      { ...DEFAULT_SETTINGS, dailyGoalMinutes: 30 },
      5,
    );
    const restored = parseBackup(text);
    expect(restored.sessions).toEqual([session]);
    expect(restored.dailyGoalMinutes).toBe(30);
    const [b] = restored.books;
    expect({ ...b, cover: null }).toEqual({ ...book, cover: null });
    expect(b.cover?.type).toBe('image/jpeg');
    expect([...new Uint8Array(b.cover?.bytes ?? new ArrayBuffer(0))]).toEqual([
      1, 2, 3, 250,
    ]);
  });

  it.each([
    ['not json', /not a nook backup/],
    ['{"app":"other"}', /not a nook backup/],
    ['{"app":"nook","version":99,"books":[],"sessions":[]}', /newer version/],
    [
      '{"app":"nook","version":1,"books":{},"sessions":[]}',
      /invalid book list/,
    ],
    [
      '{"app":"nook","version":1,"books":[{"id":"x"}],"sessions":[]}',
      /invalid/,
    ],
  ])('rejects %s', (text, message) => {
    expect(() => parseBackup(text)).toThrow(BackupFormatError);
    expect(() => parseBackup(text)).toThrow(message);
  });

  it('rejects duplicate ids', () => {
    const text = createBackup([book, book], [], DEFAULT_SETTINGS, 5);
    expect(() => parseBackup(text)).toThrow(/same item twice/);
  });

  it('reads a version 1 backup and drops its page counts', () => {
    const v1 = JSON.parse(createBackup([book], [], DEFAULT_SETTINGS, 5));
    v1.version = 1;
    v1.books[0].pages = 412;
    const [b] = parseBackup(JSON.stringify(v1)).books;
    expect(b).not.toHaveProperty('pages');
    expect(b.currentPage).toBe(100);
  });

  it('rejects a cover that is not an image', () => {
    const text = createBackup(
      [{ ...book, cover: { type: 'text/html', bytes: new ArrayBuffer(1) } }],
      [],
      DEFAULT_SETTINGS,
      5,
    );
    expect(() => parseBackup(text)).toThrow(/cover/);
  });

  it('rejects a cover with broken base64', () => {
    const text = createBackup([book], [], DEFAULT_SETTINGS, 5).replace(
      /base64,[^"]*/,
      'base64,A',
    );
    expect(() => parseBackup(text)).toThrow(BackupFormatError);
  });

  it('rejects a negative current page', () => {
    const text = createBackup(
      [{ ...book, currentPage: -1 }],
      [],
      DEFAULT_SETTINGS,
      5,
    );
    expect(() => parseBackup(text)).toThrow(/current page/);
  });
});
