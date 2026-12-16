import { useEffect, useRef, useState } from 'react';
import { pageLabel } from '../lib/format';
import { latestSession } from '../lib/sessions';
import type { Book } from '../lib/types';
import { useLibrary } from '../state/library-context';
import { BookEditForm } from './book-edit-form';
import { Cover } from './cover';
import { SessionEditForm } from './session-edit-form';
import { SessionList } from './session-list';
import { Sheet } from './sheet';
import { StarRating } from './star-rating';

/** How long typing must pause before notes are saved. */
const NOTES_DELAY_MS = 500;

interface BookSheetProps {
  book: Book;
  onClose: () => void;
  onStartReading: (book: Book) => void;
}

/** Details for one book, shown when its spine is tapped. */
export function BookSheet({ book, onClose, onStartReading }: BookSheetProps) {
  const { sessions, updateBook, removeBook } = useLibrary();
  const [notes, setNotes] = useState(book.notes);
  const [mode, setMode] = useState<'view' | 'editBook' | 'editSession'>('view');
  // Which action is waiting for a second tap: neither can be undone here.
  const [confirming, setConfirming] = useState<'remove' | 'finish' | null>(
    null,
  );
  const latest = latestSession(book, sessions);

  // Notes are saved shortly after typing stops and when the sheet closes,
  // because iOS can close a sheet without the text box losing focus.
  // Kept in refs so the timer and the close handler see the latest values.
  const sentNotes = useRef(book.notes);
  const typedNotes = useRef(notes);
  const saveNotesRef = useRef((text: string) => {
    if (text === sentNotes.current) return;
    const previous = sentNotes.current;
    sentNotes.current = text;
    // This first render's `updateBook` stays usable: it reads the saved
    // books from the provider's refs, not from this render.
    void updateBook(book.id, { notes: text }).then((saved) => {
      // Let the next change or close try again.
      if (!saved && sentNotes.current === text) sentNotes.current = previous;
    });
  });
  const saveNotes = (text: string) => saveNotesRef.current(text);
  useEffect(() => {
    typedNotes.current = notes;
    const save = saveNotesRef.current;
    const timeout = window.setTimeout(() => save(notes), NOTES_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [notes]);
  useEffect(() => {
    const save = saveNotesRef.current;
    return () => save(typedNotes.current);
  }, []);

  const head = (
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
  );

  if (mode === 'editBook') {
    return (
      <Sheet title={book.title} onClose={onClose}>
        {head}
        <BookEditForm book={book} onDone={() => setMode('view')} />
      </Sheet>
    );
  }
  if (mode === 'editSession' && latest) {
    return (
      <Sheet title={book.title} onClose={onClose}>
        {head}
        <SessionEditForm
          book={book}
          session={latest}
          onDone={() => setMode('view')}
        />
      </Sheet>
    );
  }

  return (
    <Sheet title={book.title} onClose={onClose}>
      {head}

      <p className="book-sheet-page">
        {book.status === 'reading' && pageLabel(book.currentPage)}
        <button
          type="button"
          className="btn btn-text btn-small"
          onClick={() => setMode('editBook')}
        >
          Edit details
        </button>
      </p>

      {book.status === 'finished' && (
        <StarRating
          value={book.rating}
          onChange={(rating) => void updateBook(book.id, { rating })}
        />
      )}

      <label className="field">
        <span className="label">Notes</span>
        <textarea
          rows={3}
          value={notes}
          placeholder="Thoughts, quotes, where you found it…"
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => saveNotes(notes)}
        />
      </label>

      <SessionList
        sessions={sessions.filter((s) => s.bookId === book.id)}
        editableId={latest?.id ?? null}
        onEdit={() => setMode('editSession')}
      />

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
                void updateBook(book.id, {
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
          {book.status === 'reading' ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onStartReading(book)}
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
          ) : (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                void updateBook(book.id, {
                  status: 'reading',
                  finishedAt: null,
                })
              }
            >
              Mark as reading again
            </button>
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
