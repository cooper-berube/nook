import { useElementWidth } from '../state/hooks';
import {
  isLightColor,
  layoutRows,
  spineHeightPercent,
  spineWidth,
} from '../lib/spine';
import type { Book } from '../lib/types';

const GAP = 3;
const SLOT_WIDTH = 24;
const MIN_ROWS = 2;

interface BookcaseProps {
  books: Book[];
  onSelect: (book: Book) => void;
  onAdd: () => void;
}

/** The wooden bookcase; it gains a shelf whenever the last one fills up. */
export function Bookcase({ books, onSelect, onAdd }: BookcaseProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const rows =
    width > 0
      ? layoutRows(books, (b) => spineWidth(b.title), width, GAP, SLOT_WIDTH)
      : [[...books]];
  // layoutRows leaves room for the "+" slot at the end of its last row.
  const plusRow = rows.length - 1;
  while (rows.length < MIN_ROWS) rows.push([]);

  return (
    <div className="bookcase">
      {rows.map((row, i) => (
        <div className="shelf-row" key={i} ref={i === 0 ? ref : undefined}>
          {row.map((book) => (
            <button
              key={book.id}
              type="button"
              className="spine"
              style={{
                width: spineWidth(book.title),
                height: `${spineHeightPercent(book.id)}%`,
                background: book.spineColor,
                color: isLightColor(book.spineColor)
                  ? 'var(--ink)'
                  : 'var(--cream-light)',
              }}
              aria-label={`${book.title}, ${
                book.status === 'reading' ? 'reading' : 'finished'
              }`}
              onClick={() => onSelect(book)}
            >
              <span className="spine-title">{book.title}</span>
              {book.status === 'reading' && (
                <span className="spine-ribbon" aria-hidden="true" />
              )}
            </button>
          ))}
          {i === plusRow && (
            <button
              type="button"
              className="spine-slot"
              style={{ width: SLOT_WIDTH }}
              aria-label="Add a book"
              onClick={onAdd}
            >
              +
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
