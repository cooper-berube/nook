import { useState } from 'react';
import type { Book } from '../lib/types';
import { currentBook } from '../state/hooks';
import { useLibrary } from '../state/library-context';
import { BookSheet } from './book-sheet';
import { Bookcase } from './bookcase';
import { PlusIcon } from './icons';
import { KeepReadingCard } from './keep-reading-card';

interface ShelfViewProps {
  onAdd: () => void;
  onStartReading: (book: Book) => void;
}

/** Home screen: the bookcase and the book being read. */
export function ShelfView({ onAdd, onStartReading }: ShelfViewProps) {
  const { books, sessions } = useLibrary();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = books.find((b) => b.id === selectedId) ?? null;
  const current = currentBook(books, sessions);

  return (
    <main className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">Your library</span>
          <h1>My shelf</h1>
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

      <Bookcase
        books={books}
        onSelect={(b) => setSelectedId(b.id)}
        onAdd={onAdd}
      />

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
