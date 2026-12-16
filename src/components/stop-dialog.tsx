import { useRef, useState } from 'react';
import type { StopResult } from '../lib/reading-math';
import type { Book } from '../lib/types';
import { usePageEntry } from '../state/use-page-entry';
import { PageEntryFields } from './page-entry-fields';
import { SessionPreview } from './session-preview';
import { Sheet } from './sheet';

interface StopDialogProps {
  book: Book;
  durationSec: number;
  /** Called with the page range and the time read, which may be edited. */
  onSave: (result: StopResult, durationSec: number) => Promise<void>;
  onDiscard: () => void;
  onCancel: () => void;
}

/** Asks where the reader stopped when the timer is stopped. */
export function StopDialog({
  book,
  durationSec,
  onSave,
  onDiscard,
  onCancel,
}: StopDialogProps) {
  const entry = usePageEntry(book.currentPage);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saving, setSaving] = useState(false);
  // A ref, not just state, so a quick double tap can't save twice.
  const savingRef = useRef(false);
  // Prefilled from the timer so a timer left running can be cut down.
  const timerMinutes = String(Math.round(durationSec / 60));
  const [minutes, setMinutes] = useState(timerMinutes);
  const mins = Number(minutes);
  const minutesValid =
    minutes.trim() !== '' && Number.isFinite(mins) && mins >= 0;
  // Untouched, the exact timer reading is kept rather than whole minutes.
  const seconds = minutes === timerMinutes ? durationSec : mins * 60;

  const save = async () => {
    if (!entry.result || !minutesValid || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await onSave(entry.result, seconds);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Sheet title="Where did you stop?" onClose={onCancel}>
      <h2>Where did you stop?</h2>
      <p className="muted small">
        {book.currentPage === 0
          ? 'You started from the beginning.'
          : `You started on page ${book.currentPage}.`}
      </p>
      <PageEntryFields entry={entry} currentPage={book.currentPage} />
      <label className="field inline-field">
        <span className="label">Minutes read</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
        />
      </label>
      {!minutesValid && (
        <p className="error">Enter how many minutes you read, or 0.</p>
      )}
      {entry.result && minutesValid && (
        <SessionPreview result={entry.result} durationSec={seconds} />
      )}
      <div className="button-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!entry.result || !minutesValid || saving}
          onClick={() => void save()}
        >
          {saving ? 'Saving…' : 'Save session'}
        </button>
        {confirmDiscard ? (
          <button type="button" className="btn btn-danger" onClick={onDiscard}>
            Yes, discard it
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-text"
            onClick={() => setConfirmDiscard(true)}
          >
            Discard
          </button>
        )}
      </div>
    </Sheet>
  );
}
