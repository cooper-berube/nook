import { useState } from 'react';
import { pageLabel } from '../lib/format';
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
  // Which action is waiting for a second tap: neither can be undone here.
  const [confirming, setConfirming] = useState<'remove' | 'finish' | null>(
    null,
  );

  const saveNotes = () => {
    if (notes !== book.notes) void updateBook({ ...book, notes });
  };

  return (
    <Sheet title={book.title} onClose={onClose}>
      <div className="book-sheet-head">
        <Cover book={book} size="small" ribbon={book.status === 'reading'} />
        <div>
          <h2>{book.title}</h2>
          <p className="muted">{book.author}</p>
          <span className={`pill pill-${book.status}`}>
            {book.status === 'reading' ? 'Reading now' : 'Finished'}
          </span>
        </div>
      </div>

      {book.status === 'reading' && (
        <p className="book-sheet-page">{pageLabel(book.currentPage)}</p>
      )}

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

      {confirming === 'finish' ? (
        <div className="confirm">
          <p>
            Mark <strong>{book.title}</strong> as finished?
          </p>
          <div className="button-row">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setConfirming(null)}
            >
              Not yet
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setConfirming(null);
                void updateBook({
                  ...book,
                  notes,
                  status: 'finished',
                  finishedAt: Date.now(),
                });
              }}
            >
              Finished
            </button>
          </div>
        </div>
      ) : confirming === 'remove' ? (
        <div className="confirm">
          <p>
            Remove <strong>{book.title}</strong> from your shelf? Your reading
            time stays in Stats.
          </p>
          <div className="button-row">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setConfirming(null)}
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
            <>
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
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirming('finish')}
              >
                Mark as finished
              </button>
            </>
          )}
          <button
            type="button"
            className="btn btn-text"
            onClick={() => setConfirming('remove')}
          >
            Remove from shelf
          </button>
        </div>
      )}
    </Sheet>
  );
}
