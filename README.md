# nook

Track your reading and watch your shelf grow.

nook is a reading tracker for phones, built as an offline-first PWA with
React 19, TypeScript and Vite. There's no backend: all data stays in the
browser's IndexedDB. The only network calls go to Open Library, for book
search and cover images. Pushing to `main` runs the tests and a build, then
deploys the app to GitHub Pages under `/nook/`.

## What it does

- **Shelf:** your books appear as a bookcase. Each spine gets a stable muted
  colour based on its title. Each book has a status (reading or finished), the
  page you're on, a 1–5 star rating and notes. There's also a "keep reading"
  card.
- **Adding books:** search Open Library (duplicate results are merged), or scan
  the ISBN barcode with the camera. The scanner uses `zxing-wasm`, which only
  loads when you start a scan. Covers are saved as image bytes so they show
  offline. If that fails, the cover URL is kept and the service worker caches
  the image.
- **Reading timer:** you can start, pause and stop a timer. It keeps running if
  you close the app, because elapsed time is worked out from saved timestamps
  rather than counted live. When you stop, you enter either the page you're on
  or how many pages you read. Books have no page total, so you mark a book
  finished yourself.
- **Manual logging:** you can add past reading sessions by hand.
- **Stats:** bar charts of pages or minutes by week, month, year or all time,
  plus totals, pages per hour, and a ring showing progress toward your daily
  minutes goal (20 minutes by default).
- **Backup:** export and import everything as JSON, with covers included as
  data URLs. Imports are checked before anything is restored.

## How it's built

1. **`src/lib/`:** plain logic and storage, with no React code. All the tests
   live here. Functions take the current time as an argument so tests can
   control it. The main files:
   - `db.ts`: the only code that touches IndexedDB. It holds books, sessions
     and settings, and saves related changes together so they succeed or fail
     as one.
   - `timer.ts`, `stats.ts`, `reading-math.ts`, `dates.ts`: timer, stats and
     page math. Dates use local time and handle daylight-saving changes.
   - `open-library.ts`, `isbn.ts`, `barcode.ts`, `backup.ts`: search, ISBN
     handling, scanning and backup.
2. **`src/state/`:** `LibraryProvider` loads everything once and shares it
   through `useLibrary()`. Every change is saved to IndexedDB first, and the
   screen only updates if the save worked. If it fails, an error message pops
   up.
3. **`src/components/`:** the screens and UI pieces. `app.tsx` switches between
   the Shelf, Read and Stats tabs and the add-book flow without a router. If a
   timer is running when the app opens, it goes straight to the Read tab.

All styling is in one global `src/index.css`, with a cream, wood and sage
colour scheme and Fraunces and Nunito fonts. Code quality is checked with
oxlint, Prettier, strict TypeScript and vitest.
