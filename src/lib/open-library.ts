import type { CoverImage } from './types';

/** A book found in the Open Library catalog. */
export interface SearchResult {
  key: string;
  title: string;
  author: string;
  pages: number | null;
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
const FIELDS = 'key,title,author_name,number_of_pages_median,cover_i';

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

/**
 * Pull the useful fields out of an Open Library search response.
 *
 * @param json - The parsed response body.
 * @returns The results; malformed entries are skipped.
 */
export function parseSearchResponse(json: unknown): SearchResult[] {
  if (!isRecord(json) || !Array.isArray(json.docs)) return [];
  const results: SearchResult[] = [];
  for (const doc of json.docs) {
    if (!isRecord(doc) || typeof doc.key !== 'string') continue;
    if (typeof doc.title !== 'string') continue;
    const authors = Array.isArray(doc.author_name)
      ? doc.author_name.filter((a): a is string => typeof a === 'string')
      : [];
    const pages = doc.number_of_pages_median;
    results.push({
      key: doc.key,
      title: doc.title,
      author: authors.slice(0, 2).join(', ') || 'Unknown author',
      pages: typeof pages === 'number' && pages > 0 ? pages : null,
      coverId: typeof doc.cover_i === 'number' ? doc.cover_i : null,
    });
  }
  return results;
}

/**
 * Search the catalog by title or author.
 *
 * @param query - What the reader typed.
 * @param signal - Aborts the request when a newer search starts.
 * @returns Up to 12 results.
 * @throws CatalogError if the catalog cannot be reached.
 */
export async function searchBooks(
  query: string,
  signal: AbortSignal,
): Promise<SearchResult[]> {
  const url = `${SEARCH_URL}?q=${encodeURIComponent(query)}&fields=${FIELDS}&limit=12`;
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
