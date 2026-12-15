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
  /** The page range, once the entry is valid. */
  result: StopResult | null;
  /** Why the entry is not valid, if it has been filled in. */
  error: string | null;
}

/**
 * Track the page input and work out the page range as the reader types.
 *
 * @param currentPage - The page the reader was on.
 * @param totalPages - The book's page count.
 * @returns The entry state.
 */
export function usePageEntry(
  currentPage: number,
  totalPages: number,
): PageEntry {
  const [mode, setMode] = useState<EntryMode>('onPage');
  const [value, setValue] = useState('');
  let result: StopResult | null = null;
  let error: string | null = null;
  if (value.trim() !== '') {
    const n = Number(value);
    const input: StopInput =
      mode === 'onPage'
        ? { kind: 'onPage', page: n }
        : { kind: 'readPages', pages: n };
    try {
      result = resolveStop(input, currentPage, totalPages);
    } catch (err) {
      if (!(err instanceof PageInputError)) throw err;
      error = err.message;
    }
  }
  return { mode, setMode, value, setValue, result, error };
}
