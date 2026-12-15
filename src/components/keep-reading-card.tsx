import { progressPercent } from '../lib/reading-math';
import type { Book } from '../lib/types';
import { Cover } from './cover';

interface KeepReadingCardProps {
  book: Book;
  onStart: () => void;
}

/** Shortcut to the book being read, under the shelf. */
export function KeepReadingCard({ book, onStart }: KeepReadingCardProps) {
  const percent = progressPercent(book.currentPage, book.pages);
  return (
    <section className="card keep-reading">
      <Cover book={book} size="small" />
      <div className="keep-reading-body">
        <span className="eyebrow">Keep reading</span>
        <strong>{book.title}</strong>
        <div className="progress-bar">
          <span style={{ width: `${percent}%` }} />
        </div>
        <span className="muted small">
          Page {book.currentPage} of {book.pages}
        </span>
      </div>
      <button
        type="button"
        className="btn btn-primary btn-small"
        onClick={onStart}
      >
        Start
      </button>
    </section>
  );
}
