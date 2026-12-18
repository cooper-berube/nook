import { stackLengthPercent, stackOffset, usesDarkFoil } from '../lib/spine';
import { stackOrder } from '../lib/stack';
import type { Book } from '../lib/types';
import { RoomDecor } from './reading-room';

interface BookStackProps {
  books: Book[];
  onSelect: (book: Book) => void;
  onAdd: () => void;
}

/** A small pile of books lying flat on a nightstand, for a new library. */
export function BookStack({ books, onSelect, onAdd }: BookStackProps) {
  const order = stackOrder(books);

  return (
    <div>
      <div className="nightstand-items">
        <div className="book-stack">
          <button type="button" className="stack-slot" onClick={onAdd}>
            + Next up
          </button>
          {order.map((book) => (
            <button
              key={book.id}
              type="button"
              className={
                usesDarkFoil(book.spineColor)
                  ? 'stack-book spine-light'
                  : 'stack-book'
              }
              style={{
                width: `${stackLengthPercent(book.title)}%`,
                marginLeft: stackOffset(book.id),
                backgroundColor: book.spineColor,
              }}
              aria-label={`${book.title}, ${
                book.status === 'reading' ? 'reading' : 'finished'
              }`}
              onClick={() => onSelect(book)}
            >
              <span className="stack-title">{book.title}</span>
              {book.status === 'reading' && (
                <span className="stack-ribbon" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
        <RoomDecor />
      </div>
      <div className="nightstand" aria-hidden="true">
        <div className="nightstand-top" />
        <div className="nightstand-body">
          <span className="nightstand-handle" />
        </div>
        <div className="nightstand-legs">
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
