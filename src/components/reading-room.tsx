import type { ReactNode } from 'react';

interface ReadingRoomProps {
  /** `stack` leaves room above the nightstand; `shelf` fits the bookcase. */
  mode: 'stack' | 'shelf';
  children: ReactNode;
}

/**
 * The warm room behind the books: a wall with a glow and an arched window.
 * The same room sits behind the stack and the bookcase, so moving from one
 * to the other feels like the nightstand grew into a bookcase.
 */
export function ReadingRoom({ mode, children }: ReadingRoomProps) {
  return (
    <section className={`reading-room reading-room-${mode}`}>
      <div className="room-glow" aria-hidden="true" />
      <div className="room-window" aria-hidden="true" />
      <div className="room-content">{children}</div>
    </section>
  );
}

/** A steaming mug and a potted plant, set beside or on top of the books. */
export function RoomDecor() {
  return (
    <svg
      className="room-decor"
      width="88"
      height="64"
      viewBox="0 0 88 64"
      aria-hidden="true"
    >
      <path
        d="M8 14c-2-3 2-5 0-8M16 14c-2-3 2-5 0-8"
        fill="none"
        stroke="#b9a58a"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M30 34h4a5 5 0 0 1 0 10h-4"
        fill="none"
        stroke="#f6efe3"
        strokeWidth="3"
      />
      <rect x="2" y="20" width="30" height="44" rx="5" fill="#f6efe3" />
      <rect x="2" y="32" width="30" height="5" fill="#d9b48c" />
      <path d="M58 4c-10 4-12 16-6 26 4-8 6-18 6-26z" fill="#6f8f5a" />
      <path d="M66 10c10 2 14 12 8 22-6-6-10-14-8-22z" fill="#5e7d4f" />
      <path
        d="M58 32V14M60 32l8-14"
        stroke="#4d6a40"
        strokeWidth="1.5"
        fill="none"
      />
      <rect x="46" y="30" width="30" height="6" rx="1" fill="#a8553a" />
      <path d="M48 36h26l-3 28H51z" fill="#b5653f" />
    </svg>
  );
}
