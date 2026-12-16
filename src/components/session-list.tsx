import { useState } from 'react';
import { formatMinutes } from '../lib/format';
import type { Session } from '../lib/types';

const SHOWN = 5;

interface SessionListProps {
  /** The book's sessions, in any order. */
  sessions: readonly Session[];
  /** The one session that can be changed (see `latestSession`), if any. */
  editableId: string | null;
  onEdit: (session: Session) => void;
}

function formatDay(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** A book's reading sessions, newest first; only the latest can be edited. */
export function SessionList({
  sessions,
  editableId,
  onEdit,
}: SessionListProps) {
  const [showAll, setShowAll] = useState(false);
  if (sessions.length === 0) return null;
  const sorted = [...sessions].sort((a, b) => b.startedAt - a.startedAt);
  const shown = showAll ? sorted : sorted.slice(0, SHOWN);

  return (
    <section className="history">
      <h3>Reading history</h3>
      <ul className="session-list">
        {shown.map((s) => (
          <li key={s.id} className="session-row">
            <div>
              <strong>{formatDay(s.startedAt)}</strong>
              <span className="muted small">
                Page {s.startPage} → {s.endPage} ·{' '}
                {formatMinutes(s.durationSec / 60)}
              </span>
            </div>
            {s.id === editableId && (
              <button
                type="button"
                className="btn btn-text btn-small"
                onClick={() => onEdit(s)}
              >
                Edit
              </button>
            )}
          </li>
        ))}
      </ul>
      {sorted.length > SHOWN && (
        <button
          type="button"
          className="link"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? 'Show fewer' : `Show all ${sorted.length}`}
        </button>
      )}
    </section>
  );
}
