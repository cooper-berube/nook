import type { PageEntry } from '../state/use-page-entry';

interface PageEntryFieldsProps {
  entry: PageEntry;
  currentPage: number;
}

/** "I'm on page ___" or "I read ___ pages", with a live check. */
export function PageEntryFields({ entry, currentPage }: PageEntryFieldsProps) {
  return (
    <div className="page-entry">
      <div className="segmented" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={entry.mode === 'onPage'}
          onClick={() => entry.setMode('onPage')}
        >
          I'm on page
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={entry.mode === 'readPages'}
          onClick={() => entry.setMode('readPages')}
        >
          I read
        </button>
      </div>
      <label className="field inline-field">
        <span className="label">
          {entry.mode === 'onPage' ? "I'm on page" : 'I read'}
        </span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          placeholder={entry.mode === 'onPage' ? String(currentPage) : '0'}
          value={entry.value}
          onChange={(e) => entry.setValue(e.target.value)}
          autoFocus
        />
        <span className="label">{entry.mode === 'onPage' ? '' : 'pages'}</span>
      </label>
      {entry.error && <p className="error">{entry.error}</p>}
      <label className="check-field">
        <input
          type="checkbox"
          checked={entry.finished}
          onChange={(e) => entry.setFinished(e.target.checked)}
        />
        I finished the book
      </label>
    </div>
  );
}
