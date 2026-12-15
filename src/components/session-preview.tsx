import { formatMinutes } from '../lib/format';
import { pagesPerHour } from '../lib/reading-math';
import type { StopResult } from '../lib/reading-math';

interface SessionPreviewProps {
  result: StopResult;
  durationSec: number;
}

/** Pages, minutes and pace for a session about to be saved. */
export function SessionPreview({ result, durationSec }: SessionPreviewProps) {
  const pace = pagesPerHour(result.pagesRead, durationSec);
  return (
    <div className="session-preview">
      <p className="muted small">
        Page {result.startPage} → {result.endPage}
      </p>
      <div className="tiles">
        <div className="tile">
          <span className="label">Pages</span>
          <strong>{result.pagesRead}</strong>
        </div>
        <div className="tile">
          <span className="label">Time</span>
          <strong>{formatMinutes(durationSec / 60)}</strong>
        </div>
        <div className="tile">
          <span className="label">Pace</span>
          <strong>
            {pace ?? '–'}
            <small> pg/hr</small>
          </strong>
        </div>
      </div>
      {result.finished && (
        <p className="celebrate">That's the last page — book finished!</p>
      )}
    </div>
  );
}
