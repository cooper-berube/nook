import { useState } from 'react';
import { BookEditError, parseBookEdit } from '../lib/books';
import type { Book } from '../lib/types';
import { useLibrary } from '../state/library-context';

interface BookEditFormProps {
  book: Book;
  onDone: () => void;
}

/** Change a book's title, author and current page. */
export function BookEditForm({ book, onDone }: BookEditFormProps) {
  const { updateBook } = useLibrary();
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author);
  const [page, setPage] = useState(String(book.currentPage));
  const [saving, setSaving] = useState(false);

  let error: string | null = null;
  let edit: ReturnType<typeof parseBookEdit> | null = null;
  try {
    edit = parseBookEdit({ title, author, currentPage: page });
  } catch (err) {
    if (!(err instanceof BookEditError)) throw err;
    error = err.message;
  }

  const save = async () => {
    if (!edit || saving) return;
    setSaving(true);
    const saved = await updateBook(book.id, edit);
    setSaving(false);
    if (saved) onDone();
  };

  return (
    <div className="edit-form">
      <h3>Edit book</h3>
      <label className="field">
        <span className="label">Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="field">
        <span className="label">Author</span>
        <input value={author} onChange={(e) => setAuthor(e.target.value)} />
      </label>
      <label className="field inline-field">
        <span className="label">On page</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={page}
          onChange={(e) => setPage(e.target.value)}
        />
      </label>
      <p className="muted small">
        Changing the page here doesn't change your reading history.
      </p>
      {error && <p className="error">{error}</p>}
      <div className="button-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={edit === null || saving}
          onClick={() => void save()}
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="btn btn-text" onClick={onDone}>
          Cancel
        </button>
      </div>
    </div>
  );
}
