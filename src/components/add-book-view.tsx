import { useEffect, useState } from 'react';
import { newId } from '../lib/id';
import {
  CatalogError,
  coverUrl,
  fetchCover,
  searchBooks,
} from '../lib/open-library';
import type { SearchResult } from '../lib/open-library';
import { pickSpineColor } from '../lib/spine';
import type { Book, BookStatus } from '../lib/types';
import { useLibrary } from '../state/library-context';
import { BackIcon, PlusIcon, SearchIcon } from './icons';

interface AddBookViewProps {
  onDone: (book: Book | null) => void;
}

type Draft = Pick<SearchResult, 'title' | 'author' | 'coverId'> & {
  key: string;
  pages: string;
  status: BookStatus;
  startPage: string;
};

function draftFrom(r: SearchResult): Draft {
  return {
    key: r.key,
    title: r.title,
    author: r.author,
    coverId: r.coverId,
    pages: r.pages ? String(r.pages) : '',
    status: 'reading',
    startPage: '0',
  };
}

const MIN_QUERY = 2;

const MANUAL: Draft = {
  key: 'manual',
  title: '',
  author: '',
  coverId: null,
  pages: '',
  status: 'reading',
  startPage: '0',
};

/** Search the catalog and put a book on the shelf. */
export function AddBookView({ onDone }: AddBookViewProps) {
  const { addBook } = useLibrary();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_QUERY) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setSearching(true);
      setError(null);
      searchBooks(q, controller.signal)
        .then((r) => {
          setResults(r);
          setSearching(false);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setSearching(false);
          setError(
            !navigator.onLine
              ? "You're offline — you can still add a book by hand."
              : err instanceof CatalogError
                ? err.message
                : 'Search failed. Please try again.',
          );
        });
    }, 350);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  const showResults = query.trim().length >= MIN_QUERY;
  const pages = Number(draft?.pages);
  const startPage = Number(draft?.startPage);
  const draftError = !draft
    ? null
    : !draft.title.trim()
      ? 'Add a title.'
      : !Number.isInteger(pages) || pages < 1
        ? 'Add the page count.'
        : draft.status === 'reading' &&
            (!Number.isInteger(startPage) ||
              startPage < 0 ||
              startPage >= pages)
          ? `The current page must be between 0 and ${pages - 1}.`
          : null;

  const save = async (d: Draft) => {
    setSaving(true);
    const cover = d.coverId === null ? null : await fetchCover(d.coverId);
    const now = Date.now();
    const finished = d.status === 'finished';
    const book: Book = {
      id: newId(),
      title: d.title.trim(),
      author: d.author.trim() || 'Unknown author',
      pages,
      cover,
      coverUrl: !cover && d.coverId !== null ? coverUrl(d.coverId, 'M') : null,
      spineColor: pickSpineColor(d.title),
      status: d.status,
      currentPage: finished ? pages : startPage,
      rating: null,
      notes: '',
      addedAt: now,
      finishedAt: finished ? now : null,
    };
    const added = await addBook(book);
    setSaving(false);
    if (added) onDone(book);
  };

  return (
    <main className="screen add-screen">
      <header className="add-header">
        <button
          type="button"
          className="icon-btn"
          aria-label="Back"
          onClick={() => onDone(null)}
        >
          <BackIcon />
        </button>
        <h1>Add a book</h1>
      </header>

      <label className="field">
        <span className="label">Search by title or author</span>
        <span className="search-box">
          <SearchIcon width="18" height="18" />
          <input
            type="search"
            placeholder="e.g. The Hobbit"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </span>
      </label>

      {showResults && searching && <p className="muted small">Searching…</p>}
      {showResults && error && <p className="error">{error}</p>}

      <ul className="results">
        {(showResults ? results : []).map((r) => (
          <li key={r.key} className="card result">
            <div className="result-row">
              {r.coverId !== null ? (
                <img
                  className="result-cover"
                  src={coverUrl(r.coverId, 'S')}
                  alt=""
                  loading="lazy"
                />
              ) : (
                <span
                  className="result-cover"
                  style={{ background: pickSpineColor(r.title) }}
                />
              )}
              <div className="result-text">
                <strong>{r.title}</strong>
                <span className="muted small">
                  {r.author}
                  {r.pages ? ` · ${r.pages} pages` : ''}
                </span>
              </div>
              <button
                type="button"
                className="round-btn round-btn-outline"
                aria-label={`Add ${r.title}`}
                aria-expanded={draft?.key === r.key}
                onClick={() =>
                  setDraft(draft?.key === r.key ? null : draftFrom(r))
                }
              >
                <PlusIcon width="18" height="18" />
              </button>
            </div>
            {draft?.key === r.key && (
              <DraftForm
                draft={draft}
                manual={false}
                error={draftError}
                saving={saving}
                onChange={setDraft}
                onSave={() => void save(draft)}
              />
            )}
          </li>
        ))}
      </ul>

      {draft?.key === 'manual' ? (
        <div className="card result">
          <DraftForm
            draft={draft}
            manual
            error={draftError}
            saving={saving}
            onChange={setDraft}
            onSave={() => void save(draft)}
          />
        </div>
      ) : (
        <button
          type="button"
          className="link"
          onClick={() => setDraft({ ...MANUAL, title: query.trim() })}
        >
          Can't find it? Add it by hand
        </button>
      )}
    </main>
  );
}

interface DraftFormProps {
  draft: Draft;
  manual: boolean;
  error: string | null;
  saving: boolean;
  onChange: (draft: Draft) => void;
  onSave: () => void;
}

function DraftForm({
  draft,
  manual,
  error,
  saving,
  onChange,
  onSave,
}: DraftFormProps) {
  return (
    <div className="draft">
      {manual && (
        <>
          <label className="field">
            <span className="label">Title</span>
            <input
              value={draft.title}
              onChange={(e) => onChange({ ...draft, title: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="label">Author</span>
            <input
              value={draft.author}
              onChange={(e) => onChange({ ...draft, author: e.target.value })}
            />
          </label>
        </>
      )}
      <div className="segmented" role="tablist">
        {(['reading', 'finished'] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={draft.status === s}
            onClick={() => onChange({ ...draft, status: s })}
          >
            {s === 'reading' ? 'Reading now' : 'Finished'}
          </button>
        ))}
      </div>
      <div className="field-grid">
        <label className="field">
          <span className="label">Pages</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={draft.pages}
            onChange={(e) => onChange({ ...draft, pages: e.target.value })}
          />
        </label>
        {draft.status === 'reading' && (
          <label className="field">
            <span className="label">On page</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={draft.startPage}
              onChange={(e) =>
                onChange({ ...draft, startPage: e.target.value })
              }
            />
          </label>
        )}
      </div>
      {error && draft.pages !== '' && <p className="error">{error}</p>}
      <button
        type="button"
        className="btn btn-primary btn-wide"
        disabled={error !== null || saving}
        onClick={onSave}
      >
        {saving ? 'Adding…' : 'Add to shelf'}
      </button>
    </div>
  );
}
