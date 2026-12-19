import { useRef, useState } from 'react';
import { fromDateInputValue, toDateInputValue } from '../lib/dates';
import type { StopResult } from '../lib/reading-math';
import type { Book } from '../lib/types';
import { useNow } from '../state/hooks';
import { usePageEntry } from '../state/use-page-entry';
import { PageEntryFields } from './page-entry-fields';
import { SessionPreview } from './session-preview';
import { Sheet } from './sheet';

interface LogSessionDialogProps {
  book: Book;
  onSave: (
    result: StopResult,
    startedAt: number,
    durationSec: number,
  ) => Promise<void>;
  onCancel: () => void;
}

/** Log a session after the fact, without the timer. */
export function LogSessionDialog({
  book,
  onSave,
  onCancel,
}: LogSessionDialogProps) {
  const entry = usePageEntry(book.currentPage);
  const today = toDateInputValue(useNow(60_000));
  const [minutes, setMinutes] = useState('');
  const [date, setDate] = useState(today);
  const mins = Number(minutes);
  const minutesValid =
    minutes.trim() !== '' && Number.isFinite(mins) && mins >= 0;
  const day = fromDateInputValue(date);

  const [saving, setSaving] = useState(false);
  // A ref, not just state, so a quick double tap can't save twice.
  const savingRef = useRef(false);

  const save = async () => {
    if (!entry.result || day === null || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    // A past day is stored at noon; today uses the current time. iOS
    // ignores the input's max, so a future day is clamped to now.
    const now = Date.now();
    const startedAt = date === toDateInputValue(now) ? now : Math.min(day, now);
    try {
      await onSave(entry.result, startedAt, mins * 60);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Sheet title="Log a session" onClose={onCancel}>
      <h2>Log a session</h2>
      <p className="muted small">
        {book.title} ·{' '}
        {book.currentPage === 0
          ? "you hadn't started it yet."
          : `you were on page ${book.currentPage}.`}
      </p>
      <PageEntryFields entry={entry} currentPage={book.currentPage} />
      <div className="field-grid">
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
        <label className="field">
          <span className="label">Day</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      </div>
      {entry.result && minutesValid && (
        <SessionPreview result={entry.result} durationSec={mins * 60} />
      )}
      <div className="button-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!entry.result || !minutesValid || day === null || saving}
          onClick={() => void save()}
        >
          {saving ? 'Saving…' : 'Save session'}
        </button>
        <button type="button" className="btn btn-text" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </Sheet>
  );
}
