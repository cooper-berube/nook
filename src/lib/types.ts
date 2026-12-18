/** Whether a book is on the go or done. */
export type BookStatus = 'reading' | 'finished';

/** Cover image bytes stored on the device so they show offline. */
export interface CoverImage {
  type: string;
  bytes: ArrayBuffer;
}

/** A book on the shelf. */
export interface Book {
  id: string;
  title: string;
  author: string;
  /** Stored image bytes, when the cover could be downloaded. */
  cover: CoverImage | null;
  /** Remote cover URL, used when the bytes could not be stored. */
  coverUrl: string | null;
  spineColor: string;
  status: BookStatus;
  /** The page the reader is on, as they last reported it. */
  currentPage: number;
  /** 1–5 stars, or null when not rated. */
  rating: number | null;
  notes: string;
  addedAt: number;
  finishedAt: number | null;
}

/** One sitting of reading, from the timer or logged by hand. */
export interface Session {
  id: string;
  bookId: string;
  startedAt: number;
  /** Time spent reading; paused time is not counted. */
  durationSec: number;
  startPage: number;
  endPage: number;
}

/**
 * A reading timer that survives the app being closed.
 *
 * Elapsed time is always derived from these timestamps rather than counted
 * by an interval, so locking the phone or killing the app loses nothing.
 */
export interface ActiveTimer {
  bookId: string;
  startedAt: number;
  /** Time read before the latest resume. */
  accumulatedMs: number;
  /** When the timer last started running, or null while paused. */
  runningSince: number | null;
}

/** How the books on the shelf are ordered. */
export type ShelfSort =
  | 'added'
  | 'title'
  | 'author'
  | 'status'
  | 'pages'
  | 'time'
  | 'last-read'
  | 'finished'
  | 'rating';

/** App-wide settings. */
export interface Settings {
  dailyGoalMinutes: number;
  timer: ActiveTimer | null;
  shelfSort: ShelfSort;
}

/**
 * Settings for a fresh install: a 20-minute goal, no timer, and the shelf in
 * the order books were added.
 */
export const DEFAULT_SETTINGS: Settings = {
  dailyGoalMinutes: 20,
  timer: null,
  shelfSort: 'added',
};
