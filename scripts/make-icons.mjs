// Draws the app icons (a small bookshelf) as PNGs with no image libraries.
// Run with `npm run icons`; the output goes to public/.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0xf3, 0xec, 0xdf];
const WOOD = [0x8b, 0x5a, 0x33];
const BACK = [0xef, 0xe3, 0xcc];
const SPINES = [
  { color: [0x5e, 0x7d, 0x4f], x: 0.3, w: 0.07, h: 0.3 },
  { color: [0x44, 0x59, 0x7a], x: 0.38, w: 0.08, h: 0.34 },
  { color: [0xb5, 0x65, 0x3f], x: 0.47, w: 0.06, h: 0.27 },
  { color: [0xc2, 0xa0, 0x4e], x: 0.54, w: 0.07, h: 0.32 },
  { color: [0x4f, 0x8a, 0x87], x: 0.62, w: 0.08, h: 0.29 },
];

function draw(size) {
  const px = new Uint8Array(size * size * 3);
  const fill = (x0, y0, x1, y1, rgb) => {
    for (let y = Math.round(y0 * size); y < Math.round(y1 * size); y++) {
      for (let x = Math.round(x0 * size); x < Math.round(x1 * size); x++) {
        px.set(rgb, (y * size + x) * 3);
      }
    }
  };
  fill(0, 0, 1, 1, BG);
  // Keep everything inside the central 80% so maskable crops look right.
  fill(0.22, 0.24, 0.78, 0.76, WOOD);
  fill(0.26, 0.28, 0.74, 0.68, BACK);
  for (const s of SPINES) fill(s.x, 0.68 - s.h, s.x + s.w, 0.68, s.color);
  // Red bookmark ribbon on the second book.
  fill(0.405, 0.32, 0.425, 0.38, [0xa3, 0x3b, 0x2b]);
  return px;
}

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(size) {
  const px = draw(size);
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    Buffer.from(px.subarray(y * size * 3, (y + 1) * size * 3)).copy(
      raw,
      y * (size * 3 + 1) + 1,
    );
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png(size));
}
