import { useState } from 'react';
import { formatClock, pageLabel } from '../lib/format';
import type { StopResult } from '../lib/reading-math';
import { elapsedMs, pauseTimer, resumeTimer, startTimer } from '../lib/timer';
import type { ActiveTimer, Book } from '../lib/types';
import { currentBook, useNow } from '../state/hooks';
import { useLibrary } from '../state/library-context';
import { Cover } from './cover';
import { LogSessionDialog } from './log-session-dialog';
import { SessionPreview } from './session-preview';
import { StopDialog } from './stop-dialog';

interface TimerViewProps {
  /** The book picked with "Start reading", if any. */
  requestedBookId: string | null;
  onPickBook: (id: string) => void;
  onAddBook: () => void;
}

/** The timer has been paused to ask where the reader stopped. */
interface Stopping {
  durationSec: number;
  /** Whether it was running, so Cancel knows to resume it. */
  wasRunning: boolean;
}

interface Summary {
  title: string;
  result: StopResult;
  durationSec: number;
}

/** Full-screen reading timer for one book. */
export function TimerView({
  requestedBookId,
  onPickBook,
  onAddBook,
}: TimerViewProps) {
  const { books, sessions, settings, addSession, updateSettings } =
    useLibrary();
  const timer = settings.timer;
  const now = useNow(timer?.runningSince != null ? 1000 : null);
  const [stopping, setStopping] = useState<Stopping | null>(null);
  const [logging, setLogging] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);

  const reading = books.filter((b) => b.status === 'reading');
  const book: Book | null = timer
    ? (books.find((b) => b.id === timer.bookId) ?? null)
    : (reading.find((b) => b.id === requestedBookId) ??
      currentBook(books, sessions));

  if (timer && !book) {
    return (
      <main className="screen timer-screen timer-empty">
        <h1>That book is gone</h1>
        <p className="muted">
          A timer was still running for a book that is no longer on your shelf.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void updateSettings({ timer: null })}
        >
          Clear the timer
        </button>
      </main>
    );
  }

  if (!book) {
    return (
      <main className="screen timer-screen timer-empty">
        <h1>Nothing on the go</h1>
        <p className="muted">
          {summary
            ? `You finished ${summary.title}. Pick your next book!`
            : 'Add a book you are reading to start the timer.'}
        </p>
        <button type="button" className="btn btn-primary" onClick={onAddBook}>
          Add a book
        </button>
      </main>
    );
  }

  const running = timer?.runningSince != null;
  const elapsed = timer ? elapsedMs(timer, now) : 0;

  // Pause for real before asking where the reader stopped, so locking the
  // phone or closing the app with the question open adds no time.
  const stop = async (t: ActiveTimer) => {
    const paused = pauseTimer(t, Date.now());
    const wasRunning = paused !== t;
    if (wasRunning && !(await updateSettings({ timer: paused }))) {
      return;
    }
    setStopping({ durationSec: paused.accumulatedMs / 1000, wasRunning });
  };

  const cancelStop = (t: ActiveTimer) => {
    if (stopping?.wasRunning) {
      void updateSettings({ timer: resumeTimer(t, Date.now()) });
    }
    setStopping(null);
  };

  // Resolves to whether the session was saved. When stopping the timer,
  // clearing it is part of the same write, so a stop is never half saved.
  const saveSession = async (
    result: StopResult,
    startedAt: number,
    durationSec: number,
    clearTimer: boolean,
  ): Promise<boolean> => {
    const saved = await addSession(
      book.id,
      result,
      startedAt,
      durationSec,
      clearTimer,
    );
    if (saved) setSummary({ title: book.title, result, durationSec });
    return saved;
  };

  return (
    <main className="screen timer-screen">
      <span className="eyebrow centered">Reading session</span>

      <div className="halo">
        <Cover book={book} size="large" ribbon />
      </div>

      <h2 className="timer-title">{book.title}</h2>
      <p className="muted small centered">
        {!timer
          ? pageLabel(book.currentPage)
          : book.currentPage === 0
            ? 'Started from the beginning'
            : `Started on page ${book.currentPage}`}
      </p>

      {!timer && reading.length > 1 && (
        <label className="book-picker">
          <span className="sr-only">Book</span>
          <select value={book.id} onChange={(e) => onPickBook(e.target.value)}>
            {reading.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="clock" aria-live="off">
        {formatClock(elapsed)}
      </div>
      <p className="muted small centered">
        {timer ? (running ? 'Reading now' : 'Paused') : 'Ready when you are'}
      </p>

      <div className="button-row timer-buttons">
        {!timer && (
          <button
            type="button"
            className="btn btn-primary btn-wide"
            onClick={() => {
              setSummary(null);
              void updateSettings({
                timer: startTimer(book.id, Date.now()),
              });
            }}
          >
            Start
          </button>
        )}
        {timer && (
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                void updateSettings({
                  timer: running
                    ? pauseTimer(timer, Date.now())
                    : resumeTimer(timer, Date.now()),
                })
              }
            >
              {running ? 'Pause' : 'Resume'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void stop(timer)}
            >
              Stop
            </button>
          </>
        )}
      </div>

      {!timer && (
        <button type="button" className="link" onClick={() => setLogging(true)}>
          Forgot the timer? Log a session instead
        </button>
      )}

      {summary && !timer && (
        <section className="card summary-card">
          <span className="eyebrow">Last session · {summary.title}</span>
          <SessionPreview
            result={summary.result}
            durationSec={summary.durationSec}
          />
        </section>
      )}

      {timer && stopping && (
        <StopDialog
          book={book}
          durationSec={stopping.durationSec}
          onCancel={() => cancelStop(timer)}
          onDiscard={() => {
            setStopping(null);
            void updateSettings({ timer: null });
          }}
          onSave={async (result, durationSec) => {
            if (await saveSession(result, timer.startedAt, durationSec, true)) {
              setStopping(null);
            }
          }}
        />
      )}

      {logging && (
        <LogSessionDialog
          book={book}
          onCancel={() => setLogging(false)}
          onSave={async (result, startedAt, durationSec) => {
            if (await saveSession(result, startedAt, durationSec, false)) {
              setLogging(false);
            }
          }}
        />
      )}
    </main>
  );
}
