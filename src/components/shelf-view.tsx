import { useMemo, useState } from 'react';
import { isShelfSort, SHELF_SORTS, sortBooks } from '../lib/shelf-sort';
import { booksUntilShelf, usesStack } from '../lib/stack';
import type { Book, ShelfSort } from '../lib/types';
import { currentBook } from '../state/hooks';
import { useLibrary } from '../state/library-context';
import { BookSheet } from './book-sheet';
import { BookStack } from './book-stack';
import { Bookcase } from './bookcase';
import { PlusIcon } from './icons';
import { KeepReadingCard } from './keep-reading-card';
import { ReadingRoom, RoomDecor } from './reading-room';
import { Sheet } from './sheet';

interface ShelfViewProps {
  onAdd: () => void;
  onStartReading: (book: Book) => void;
}

/**
 * Home screen: the reader's books and the book being read. A small library
 * shows as a stack on a nightstand; a larger one as a bookcase.
 */
export function ShelfView({ onAdd, onStartReading }: ShelfViewProps) {
  const { books, sessions, settings, updateSettings } = useLibrary();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [choosingSort, setChoosingSort] = useState(false);
  // A value saved by a newer version of the app falls back to the default.
  const sort = isShelfSort(settings.shelfSort) ? settings.shelfSort : 'added';
  const sorted = useMemo(
    () => sortBooks(books, sessions, sort),
    [books, sessions, sort],
  );
  const selected = books.find((b) => b.id === selectedId) ?? null;
  const current = currentBook(books, sessions);
  const stacked = usesStack(books.length);
  const toShelf = booksUntilShelf(books.length);

  return (
    <main className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">Your library</span>
          <h1>{stacked ? 'My stack' : 'My shelf'}</h1>
        </div>
        <button
          type="button"
          className="round-btn"
          aria-label="Add a book"
          onClick={onAdd}
        >
          <PlusIcon />
        </button>
      </header>

      {!stacked && (
        <button
          type="button"
          className="sort-pill"
          aria-haspopup="dialog"
          onClick={() => setChoosingSort(true)}
        >
          Sort: {SHELF_SORTS.find((o) => o.value === sort)?.label}
          <span aria-hidden="true"> ▾</span>
        </button>
      )}

      {stacked ? (
        <ReadingRoom mode="stack">
          {/* The stack keeps its own order, so the shelf sort doesn't apply. */}
          <BookStack
            books={books}
            onSelect={(b) => setSelectedId(b.id)}
            onAdd={onAdd}
          />
        </ReadingRoom>
      ) : (
        <ReadingRoom mode="shelf">
          <div className="bookcase-top">
            <RoomDecor />
          </div>
          <Bookcase
            books={sorted}
            onSelect={(b) => setSelectedId(b.id)}
            onAdd={onAdd}
          />
        </ReadingRoom>
      )}

      {stacked && books.length > 0 && (
        <p className="room-pill">{toShelf} more to a shelf</p>
      )}

      {books.length === 0 && (
        <p className="empty-hint">
          Your shelf is empty. Tap <strong>+</strong> to add the book you're
          reading.
        </p>
      )}

      {current && (
        <KeepReadingCard
          book={current}
          onStart={() => onStartReading(current)}
        />
      )}

      {choosingSort && (
        <SortSheet
          value={sort}
          onChange={(next) => {
            setChoosingSort(false);
            if (next !== sort) void updateSettings({ shelfSort: next });
          }}
          onClose={() => setChoosingSort(false)}
        />
      )}

      {selected && (
        <BookSheet
          key={selected.id}
          book={selected}
          onClose={() => setSelectedId(null)}
          onStartReading={(b) => {
            setSelectedId(null);
            onStartReading(b);
          }}
        />
      )}
    </main>
  );
}

interface SortSheetProps {
  value: ShelfSort;
  onChange: (sort: ShelfSort) => void;
  onClose: () => void;
}

/** Lets the reader pick how the shelf is ordered. */
function SortSheet({ value, onChange, onClose }: SortSheetProps) {
  return (
    <Sheet title="Sort shelf" onClose={onClose}>
      <h2>Sort shelf</h2>
      <fieldset className="sort-options">
        <legend className="sr-only">Sort books by</legend>
        {SHELF_SORTS.map((o) => (
          <label key={o.value} className="sort-option">
            <input
              type="radio"
              name="shelf-sort"
              value={o.value}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
              // Tapping the current choice changes nothing, so just close.
              onClick={o.value === value ? onClose : undefined}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </fieldset>
    </Sheet>
  );
}
