import { useRef, useState } from 'react';
import { fromDateInputValue, toDateInputValue } from '../lib/dates';
import { PageInputError } from '../lib/reading-math';
import { editLatestSession } from '../lib/sessions';
import type { SessionEdit } from '../lib/sessions';
import type { Book, Session } from '../lib/types';
import { useNow } from '../state/hooks';
import { useLibrary } from '../state/library-context';

interface SessionEditFormProps {
  book: Book;
  /** The book's latest session. */
  session: Session;
  onDone: () => void;
}

/** Change or delete a book's latest session. */
export function SessionEditForm({
  book,
  session,
  onDone,
}: SessionEditFormProps) {
  const { editLatestSession: save, deleteLatestSession } = useLibrary();
  const now = useNow(60_000);
  const today = toDateInputValue(now);
  const [date, setDate] = useState(toDateInputValue(session.startedAt));
  const [minutes, setMinutes] = useState(
    String(Math.round(session.durationSec / 60)),
  );
  const [endPage, setEndPage] = useState(String(session.endPage));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  // A ref, not just state, so a quick double tap can't save twice.
  const savingRef = useRef(false);

  const day = fromDateInputValue(date);
  const mins = Number(minutes);
  const unchangedMinutes =
    minutes === String(Math.round(session.durationSec / 60));
  let edit: SessionEdit | null = null;
  let error: string | null = null;
  if (day === null) {
    error = 'Pick a day.';
  } else if (minutes.trim() === '' || !Number.isFinite(mins) || mins < 0) {
    error = 'Enter how many minutes you read, or 0.';
  } else {
    edit = {
      // Keep the time of day unless the day changed; a new day is stored
      // at noon (or now, if that is earlier), as when logging by hand.
      startedAt:
        date === toDateInputValue(session.startedAt)
          ? session.startedAt
          : Math.min(day, now),
      durationSec: unchangedMinutes ? session.durationSec : mins * 60,
      endPage: endPage.trim() === '' ? NaN : Number(endPage),
    };
    try {
      editLatestSession(book, session, edit);
    } catch (err) {
      if (!(err instanceof PageInputError)) throw err;
      error = err.message;
      edit = null;
    }
  }

  const run = async (write: () => Promise<boolean>) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      if (await write()) onDone();
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="edit-form">
      <h3>Edit session</h3>
      <p className="muted small">
        {session.startPage === 0
          ? 'Started from the beginning.'
          : `Started on page ${session.startPage}.`}{' '}
        Changing where it ended moves the book to that page.
      </p>
      <div className="field-grid">
        <label className="field">
          <span className="label">Day</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="label">Minutes read</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
      </div>
      <label className="field inline-field">
        <span className="label">Ended on page</span>
        <input
          type="number"
          inputMode="numeric"
          min={session.startPage}
          value={endPage}
          onChange={(e) => setEndPage(e.target.value)}
        />
      </label>
      {error && <p className="error">{error}</p>}

      {confirmDelete ? (
        <div className="confirm">
          <p>
            Delete this session? {book.title} goes back to{' '}
            {session.startPage === 0
              ? 'not started'
              : `page ${session.startPage}`}
            .
          </p>
          <div className="button-row">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setConfirmDelete(false)}
            >
              Keep it
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={saving}
              onClick={() =>
                void run(() => deleteLatestSession(book.id, session.id))
              }
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="button-row">
          <button
            type="button"
            className="btn btn-primary"
            disabled={edit === null || saving}
            onClick={() => {
              if (edit) void run(() => save(book.id, session.id, edit));
            }}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="btn btn-text" onClick={onDone}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-text danger-text"
            onClick={() => setConfirmDelete(true)}
          >
            Delete session
          </button>
        </div>
      )}
    </div>
  );
}
