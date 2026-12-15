/**
 * Make a random id.
 *
 * `crypto.randomUUID` only exists on HTTPS pages, and testing on a phone
 * over the local network uses plain HTTP, so fall back to random bytes.
 *
 * @returns A random 32-character hex id.
 */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
