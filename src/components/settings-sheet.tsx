import { useRef, useState } from 'react';
import { BackupFormatError, createBackup, parseBackup } from '../lib/backup';
import type { RestoredData } from '../lib/backup';
import { dayKey } from '../lib/dates';
import { useLibrary } from '../state/library-context';
import { Sheet } from './sheet';

interface SettingsSheetProps {
  onClose: () => void;
}

async function saveFile(text: string, name: string): Promise<void> {
  const file = new File([text], name, { type: 'application/json' });
  // On iPhone the share sheet ("Save to Files") is the reliable way out of
  // an installed web app; elsewhere a normal download works.
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Daily goal and backup export/import. */
export function SettingsSheet({ onClose }: SettingsSheetProps) {
  const library = useLibrary();
  const { books, sessions, settings } = library;
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<RestoredData | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Edited as text so the field can be cleared while typing a new value.
  const [goalText, setGoalText] = useState(String(settings.dailyGoalMinutes));

  // Saved as soon as it is valid (iOS may close the sheet without a blur);
  // on blur, an invalid or empty field snaps back to the saved goal.
  const changeGoal = (text: string) => {
    setGoalText(text);
    const goal = Math.round(Number(text));
    if (text.trim() !== '' && goal >= 1 && goal <= 600) {
      if (goal !== settings.dailyGoalMinutes) {
        void library.updateSettings({ dailyGoalMinutes: goal });
      }
    }
  };

  const exportBackup = () => {
    const now = Date.now();
    void saveFile(
      createBackup(books, sessions, settings, now),
      `nook-backup-${dayKey(now)}.json`,
    );
  };

  const readFile = async (file: File) => {
    setError(null);
    setMessage(null);
    try {
      setPending(parseBackup(await file.text()));
    } catch (err) {
      if (!(err instanceof BackupFormatError)) throw err;
      setError(err.message);
    }
  };

  const restore = async (data: RestoredData) => {
    const restored = await library.replaceAll({
      books: data.books,
      sessions: data.sessions,
      settings: {
        ...settings,
        dailyGoalMinutes: data.dailyGoalMinutes,
        timer: null,
      },
    });
    setPending(null);
    if (restored) {
      setGoalText(String(data.dailyGoalMinutes));
      setMessage(`Restored ${data.books.length} books.`);
    } else {
      setError("Couldn't restore the backup. Your current data is unchanged.");
    }
  };

  return (
    <Sheet title="Settings" onClose={onClose}>
      <h2>Settings</h2>
      <label className="field inline-field">
        <span className="label">Daily goal</span>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={600}
          value={goalText}
          onChange={(e) => changeGoal(e.target.value)}
          onBlur={() => setGoalText(String(settings.dailyGoalMinutes))}
        />
        <span className="label">minutes</span>
      </label>

      <h3>Backup</h3>
      <p className="muted small">
        Everything lives only on this phone. Save a backup now and then so you
        don't lose your shelf.
      </p>
      <div className="button-row">
        <button
          type="button"
          className="btn btn-primary"
          onClick={exportBackup}
        >
          Export backup
        </button>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => fileInput.current?.click()}
        >
          Import backup
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void readFile(file);
          }}
        />
      </div>

      {error && <p className="error">{error}</p>}
      {message && <p className="celebrate">{message}</p>}
      {pending && (
        <div className="confirm">
          <p>
            Replace your {books.length} books and {sessions.length} sessions
            with the backup's {pending.books.length} books and{' '}
            {pending.sessions.length} sessions? This can't be undone.
          </p>
          <div className="button-row">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setPending(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => void restore(pending)}
            >
              Replace my data
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
