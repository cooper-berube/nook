// Book barcodes: weights alternate 1 and 3; the sum is a multiple of 10.
function isbn13Valid(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(digits[i]) * (i % 2 ? 3 : 1);
  return sum % 10 === 0;
}

// Weights run 10 down to 1; the sum is a multiple of 11. A final X is 10.
function isbn10Valid(chars: string): boolean {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const c = chars[i];
    if (c === 'X' && i !== 9) return false;
    sum += (c === 'X' ? 10 : Number(c)) * (10 - i);
  }
  return sum % 11 === 0;
}

/**
 * Pull a valid ISBN out of what a barcode or a reader typed.
 *
 * Book barcodes are EAN-13 codes starting with 978 or 979. Other barcodes
 * on the cover (price add-ons, store stickers) are ignored.
 *
 * @param text - The decoded barcode text, or an ISBN typed with dashes or
 *   spaces.
 * @returns The ISBN-13 or ISBN-10, digits only, or null if the text is not a
 *   valid ISBN.
 */
export function parseIsbn(text: string): string | null {
  const s = text.replace(/[\s-]/g, '').toUpperCase();
  if (/^97[89]\d{10}$/.test(s) && isbn13Valid(s)) return s;
  if (/^\d{9}[\dX]$/.test(s) && isbn10Valid(s)) return s;
  return null;
}
