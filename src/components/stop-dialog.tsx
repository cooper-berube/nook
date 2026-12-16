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
  onSave: (result: StopResult) => Promise<void>;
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

  const save = async () => {
    if (!entry.result || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await onSave(entry.result);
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
      {entry.result && (
        <SessionPreview result={entry.result} durationSec={durationSec} />
      )}
      <div className="button-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!entry.result || saving}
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
