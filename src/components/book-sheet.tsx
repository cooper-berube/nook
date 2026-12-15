import { useState } from 'react';
import { progressPercent } from '../lib/reading-math';
import type { Book } from '../lib/types';
import { useLibrary } from '../state/library-context';
import { Cover } from './cover';
import { Sheet } from './sheet';
import { StarRating } from './star-rating';

interface BookSheetProps {
  book: Book;
  onClose: () => void;
  onStartReading: (book: Book) => void;
}

/** Details for one book, shown when its spine is tapped. */
export function BookSheet({ book, onClose, onStartReading }: BookSheetProps) {
  const { updateBook, removeBook } = useLibrary();
  const [notes, setNotes] = useState(book.notes);
  const [confirming, setConfirming] = useState(false);
  const percent = progressPercent(book.currentPage, book.pages);

  const saveNotes = () => {
    if (notes !== book.notes) void updateBook({ ...book, notes });
  };

  return (
    <Sheet title={book.title} onClose={onClose}>
      <div className="book-sheet-head">
        <Cover book={book} size="small" ribbon={book.status === 'reading'} />
        <div>
          <h2>{book.title}</h2>
          <p className="muted">
            {book.author} · {book.pages} pages
          </p>
          <span className={`pill pill-${book.status}`}>
            {book.status === 'reading' ? 'Reading now' : 'Finished'}
          </span>
        </div>
      </div>

      <div className="progress-block">
        <div className="progress-text">
          <span>
            Page {book.currentPage} of {book.pages}
          </span>
          <span>{percent}%</span>
        </div>
        <div className="progress-bar">
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>

      {book.status === 'finished' && (
        <StarRating
          value={book.rating}
          onChange={(rating) => void updateBook({ ...book, rating })}
        />
      )}

      <label className="field">
        <span className="label">Notes</span>
        <textarea
          rows={3}
          value={notes}
          placeholder="Thoughts, quotes, where you found it…"
          onChange={(e) => setNotes(e.target.value)}
          onBlur={saveNotes}
        />
      </label>

      {confirming ? (
        <div className="confirm">
          <p>
            Remove <strong>{book.title}</strong> from your shelf? Your reading
            time stays in Stats.
          </p>
          <div className="button-row">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setConfirming(false)}
            >
              Keep it
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                void removeBook(book.id);
                onClose();
              }}
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div className="button-row">
          {book.status === 'reading' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                saveNotes();
                onStartReading(book);
              }}
            >
              Start reading
            </button>
          )}
          <button
            type="button"
            className="btn btn-text"
            onClick={() => setConfirming(true)}
          >
            Remove from shelf
          </button>
        </div>
      )}
    </Sheet>
  );
}
