import { useState } from 'react';
import { PageInputError, resolveStop } from '../lib/reading-math';
import type { StopInput, StopResult } from '../lib/reading-math';

/** Which question the reader is answering. */
export type EntryMode = StopInput['kind'];

/** State for the "I'm on page ___ / I read ___ pages" input. */
export interface PageEntry {
  mode: EntryMode;
  setMode: (mode: EntryMode) => void;
  value: string;
  setValue: (value: string) => void;
  /** Whether the reader says they finished the book this session. */
  finished: boolean;
  setFinished: (finished: boolean) => void;
  /** The page range, once the entry is valid. */
  result: StopResult | null;
  /** Why the entry is not valid, if it has been filled in. */
  error: string | null;
}

/**
 * Track the page input and work out the page range as the reader types.
 *
 * @param currentPage - The page the reader was on.
 * @returns The entry state.
 */
export function usePageEntry(currentPage: number): PageEntry {
  const [mode, setMode] = useState<EntryMode>('onPage');
  const [value, setValue] = useState('');
  const [finished, setFinished] = useState(false);
  let result: StopResult | null = null;
  let error: string | null = null;
  if (value.trim() === '') {
    // Ticking "finished" without a page still counts: no pages this time.
    if (finished)
      result = resolveStop({ kind: 'readPages', pages: 0 }, currentPage, true);
  } else {
    const n = Number(value);
    const input: StopInput =
      mode === 'onPage'
        ? { kind: 'onPage', page: n }
        : { kind: 'readPages', pages: n };
    try {
      result = resolveStop(input, currentPage, finished);
    } catch (err) {
      if (!(err instanceof PageInputError)) throw err;
      error = err.message;
    }
  }
  return {
    mode,
    setMode,
    value,
    setValue,
    finished,
    setFinished,
    result,
    error,
  };
}
