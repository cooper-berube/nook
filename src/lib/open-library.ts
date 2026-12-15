import type { CoverImage } from './types';

/** A book found in the Open Library catalog. */
export interface SearchResult {
  key: string;
  title: string;
  author: string;
  coverId: number | null;
}

/** Thrown when the catalog cannot be reached or answers with an error. */
export class CatalogError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogError';
  }
}

const SEARCH_URL = 'https://openlibrary.org/search.json';
const FIELDS = 'key,title,author_name,cover_i';
/** Asked for, so enough are left after merging duplicates. */
const FETCH_LIMIT = 30;
/** Shown to the reader. */
const MAX_RESULTS = 12;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'\u2019]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * A key that is the same for catalog entries of one book: the title plus
 * the first author, ignoring case, accents and punctuation.
 *
 * @param title - The catalog title.
 * @param author - The first author, or '' if unknown.
 * @returns The key, or null if nothing is left of the title to compare.
 */
export function bookKey(title: string, author: string): string | null {
  const t = normalize(title);
  return t ? `${t}|${normalize(author)}` : null;
}

interface Entry {
  result: SearchResult;
  key: string | null;
  /** The key without a subtitle (after ":" or "("), if it has one. */
  mainKey: string | null;
}

function toEntry(doc: unknown): Entry | null {
  if (!isRecord(doc) || typeof doc.key !== 'string') return null;
  if (typeof doc.title !== 'string') return null;
  const authors = Array.isArray(doc.author_name)
    ? doc.author_name.filter((a): a is string => typeof a === 'string')
    : [];
  const author = authors[0] ?? '';
  const main = doc.title.split(/[:(]/)[0];
  return {
    result: {
      key: doc.key,
      title: doc.title,
      author: authors.slice(0, 2).join(', ') || 'Unknown author',
      coverId: typeof doc.cover_i === 'number' ? doc.cover_i : null,
    },
    key: bookKey(doc.title, author),
    mainKey: main === doc.title ? null : bookKey(main, author),
  };
}

/**
 * Pull the useful fields out of an Open Library search response.
 *
 * The catalog often lists the same book several times (reprints, typos,
 * split records), so entries with the same title and first author are
 * merged into the highest-ranked one. "Dune: Deluxe Edition" counts as
 * "Dune" only when plain "Dune" by the same author is also listed, so books
 * in a series ("Star Wars: Heir to the Empire") stay apart.
 *
 * @param json - The parsed response body.
 * @returns Up to 12 results; malformed entries are skipped.
 */
export function parseSearchResponse(json: unknown): SearchResult[] {
  if (!isRecord(json) || !Array.isArray(json.docs)) return [];
  const entries = json.docs.map(toEntry).filter((e): e is Entry => e !== null);
  const plainKeys = new Set(
    entries.filter((e) => e.mainKey === null).map((e) => e.key),
  );
  const results: SearchResult[] = [];
  const byKey = new Map<string, SearchResult>();
  for (const { result, key, mainKey } of entries) {
    const group = mainKey !== null && plainKeys.has(mainKey) ? mainKey : key;
    const seen = group === null ? undefined : byKey.get(group);
    if (seen) {
      // Keep the better-ranked entry, but borrow a cover if it has none.
      seen.coverId ??= result.coverId;
      continue;
    }
    if (group !== null) byKey.set(group, result);
    results.push(result);
  }
  return results.slice(0, MAX_RESULTS);
}

async function fetchSearch(
  q: string,
  signal: AbortSignal,
): Promise<SearchResult[]> {
  const url = `${SEARCH_URL}?q=${encodeURIComponent(q)}&fields=${FIELDS}&limit=${FETCH_LIMIT}`;
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new CatalogError("Couldn't reach the book catalog.");
  }
  if (!res.ok) throw new CatalogError('The book catalog is having trouble.');
  let body: unknown;
  try {
    body = await res.json();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new CatalogError('The book catalog sent a garbled answer.');
  }
  return parseSearchResponse(body);
}

/**
 * Search the catalog by title or author.
 *
 * @param query - What the reader typed.
 * @param signal - Aborts the request when a newer search starts.
 * @returns Up to 12 results, one per book.
 * @throws CatalogError if the catalog cannot be reached.
 */
export function searchBooks(
  query: string,
  signal: AbortSignal,
): Promise<SearchResult[]> {
  return fetchSearch(query, signal);
}

/**
 * Look up the book with an ISBN, such as one read from its barcode.
 *
 * @param isbn - A valid ISBN-10 or ISBN-13, digits only (see `parseIsbn`).
 * @param signal - Aborts the request.
 * @returns The book, or null if the catalog does not know the ISBN.
 * @throws CatalogError if the catalog cannot be reached.
 */
export async function findByIsbn(
  isbn: string,
  signal: AbortSignal,
): Promise<SearchResult | null> {
  const [result] = await fetchSearch(`isbn:${isbn}`, signal);
  return result ?? null;
}

/**
 * URL of a cover image.
 *
 * @param coverId - Open Library cover id.
 * @param size - S, M or L.
 * @returns The image URL.
 */
export function coverUrl(coverId: number, size: 'S' | 'M' | 'L'): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/**
 * Download a cover so it can be stored on the device.
 *
 * @param coverId - Open Library cover id.
 * @returns The image, or null if it could not be downloaded.
 */
export async function fetchCover(coverId: number): Promise<CoverImage | null> {
  try {
    const res = await fetch(coverUrl(coverId, 'M'), {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') ?? 'image/jpeg';
    if (!type.startsWith('image/')) return null;
    return { type, bytes: await res.arrayBuffer() };
  } catch {
    // Offline, timed out or blocked by CORS: the caller falls back to the URL.
    return null;
  }
}
