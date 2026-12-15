import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { parseIsbn } from './isbn';

/** Thrown when the barcode reader itself cannot be loaded. */
export class ScanError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScanError';
  }
}

type Reader = typeof import('zxing-wasm/reader');

let reader: Promise<Reader> | null = null;

// The reader is about 1 MB, so it is loaded only when someone scans. Its
// .wasm file is served with the app rather than from zxing-wasm's default
// CDN, so scanning does not depend on another third party.
function loadReader(): Promise<Reader> {
  reader ??= import('zxing-wasm/reader').then(async (zxing) => {
    await zxing.prepareZXingModule({
      overrides: {
        locateFile: (path, prefix) =>
          path.endsWith('.wasm') ? wasmUrl : prefix + path,
      },
      fireImmediately: true,
    });
    return zxing;
  });
  // Let a later scan retry if this load failed (for example, offline).
  reader.catch(() => {
    reader = null;
  });
  return reader;
}

/**
 * Find a book barcode in a photo and read its ISBN.
 *
 * @param image - A photo of the back of a book.
 * @returns The ISBN, or null if no book barcode could be read.
 * @throws ScanError if the barcode reader could not be loaded or the photo
 *   could not be opened.
 */
export async function readIsbnFromPhoto(image: Blob): Promise<string | null> {
  let zxing: Reader;
  try {
    zxing = await loadReader();
  } catch {
    throw new ScanError("Couldn't load the barcode reader.");
  }
  let results: Awaited<ReturnType<Reader['readBarcodes']>>;
  try {
    results = await zxing.readBarcodes(image, {
      formats: ['EAN13'],
      tryHarder: true,
      maxNumberOfSymbols: 4,
    });
  } catch {
    throw new ScanError("Couldn't open that photo.");
  }
  for (const r of results) {
    const isbn = r.isValid ? parseIsbn(r.text) : null;
    if (isbn) return isbn;
  }
  return null;
}
