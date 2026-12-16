import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Book, Session } from './types';

// An in-memory stand-in for the parts of `idb` that db.ts uses. It records
// each transaction so the tests can check which writes were grouped.
interface Write {
  op: 'put' | 'delete';
  store: string;
  value: unknown;
}

interface FakeTx {
  stores: string[];
  writes: Write[];
}

const fake = vi.hoisted(() => ({
  transactions: [] as FakeTx[],
  /** Number of connections that fail their first transaction. */
  brokenConnections: 0,
  opened: 0,
}));

vi.mock('idb', () => ({
  openDB: async () => {
    fake.opened++;
    const broken = fake.brokenConnections > 0;
    if (broken) fake.brokenConnections--;
    return {
      transaction(stores: string[]) {
        if (broken) throw new DOMException('Lost', 'InvalidStateError');
        const tx: FakeTx = { stores, writes: [] };
        fake.transactions.push(tx);
        return {
          objectStore: (store: string) => ({
            put: async (value: unknown) => {
              tx.writes.push({ op: 'put', store, value });
            },
            delete: async (value: unknown) => {
              tx.writes.push({ op: 'delete', store, value });
            },
          }),
          done: Promise.resolve(),
        };
      },
    };
  },
}));

const book = { id: 'b', currentPage: 20 } as Book;
const session = { id: 's', bookId: 'b' } as Session;

beforeEach(() => {
  vi.resetModules();
  fake.transactions = [];
  fake.brokenConnections = 0;
  fake.opened = 0;
});

describe('deleteSession', () => {
  it('deletes the session and saves the book in one transaction', async () => {
    const db = await import('./db');
    await db.deleteSession('s', book);
    expect(fake.transactions).toEqual([
      {
        stores: ['sessions', 'books'],
        writes: [
          { op: 'delete', store: 'sessions', value: 's' },
          { op: 'put', store: 'books', value: book },
        ],
      },
    ]);
  });

  it('reopens the connection and tries again once if it was lost', async () => {
    fake.brokenConnections = 1;
    const db = await import('./db');
    await db.deleteSession('s', book);
    expect(fake.opened).toBe(2);
    expect(fake.transactions).toHaveLength(1);
  });

  it('gives up after a second failure', async () => {
    fake.brokenConnections = 2;
    const db = await import('./db');
    await expect(db.deleteSession('s', book)).rejects.toThrow('Lost');
  });
});

describe('saveSession', () => {
  it('saves the session and book together, settings only if given', async () => {
    const db = await import('./db');
    await db.saveSession(session, book, null);
    expect(fake.transactions).toEqual([
      {
        stores: ['sessions', 'books', 'meta'],
        writes: [
          { op: 'put', store: 'sessions', value: session },
          { op: 'put', store: 'books', value: book },
        ],
      },
    ]);
  });
});
