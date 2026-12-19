# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

nook is an offline-first reading-tracker PWA (React 19 + TypeScript + Vite),
designed for phones. There is no backend: all data lives in the browser's
IndexedDB. The only network calls are Open Library (book search and covers).
Dependencies are deliberately few (`idb`, `zxing-wasm`, fonts); ask before
adding one.

## Commands

```sh
npm run dev            # Vite dev server (bound to all interfaces for phone testing)
npm test               # vitest run (all src/**/*.test.ts)
npx vitest run src/lib/stats.test.ts      # one test file
npx vitest run -t "name of test"          # tests matching a name
npm run typecheck      # tsc -b
npm run lint           # oxlint
npm run format:check   # prettier --check . (npm run format to fix)
npm run build          # tsc -b && vite build -> dist/
npm run icons          # regenerate public/icon-*.png from scripts/make-icons.mjs
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`
(runs `npm test` and `npm run build`). The app is served under `/nook/`, so
`base` in `vite.config.ts` must stay in sync with the Pages path.

## Architecture

Three layers, each depending only on the ones below it:

- **`src/lib/`**: pure logic and storage, no React. Everything with tests
  lives here (`*.test.ts` next to the source; vitest only picks up `.ts`, so
  components are untested). Pure functions take `now` / timestamps as
  arguments instead of calling `Date.now()`, which keeps them testable.
  - `db.ts`: the only IndexedDB access (via `idb`). Stores: `books`,
    `sessions`, and `meta` (holds `Settings` under the key `settings`).
    Multi-record changes (session + book + settings, delete book + clear
    timer, delete session + move book back, restore backup) go in a single
    transaction. `withDb` retries once with a fresh connection because iOS
    drops connections in the background. Changing the schema means bumping
    the version passed to `openDB` and adding an upgrade step. Stored
    settings are merged over `DEFAULT_SETTINGS` on load, so a new
    `Settings` field with a default needs no schema change. `db.test.ts`
    uses `vi.mock('idb')` with an in-memory fake that records transactions.
  - `types.ts`: the data model (`Book`, `Session`, `ActiveTimer`,
    `Settings`, `ShelfSort`).
  - `sessions.ts`: rules for recording a session and for correcting
    history. Only the book's latest session (`latestSession`, by page
    order) can be edited or deleted, which moves the book's `currentPage`
    so no other session needs to change.
  - `save-queue.ts`: runs saves one at a time, in order (used by the
    provider).
  - `backup.ts`: JSON export/import with covers as data URLs; validates
    input and throws `BackupFormatError`. `BACKUP_VERSION` is 2; version 1
    files (with a book page count) still import. Bump it and keep older
    versions importing when the backup shape changes.
  - `open-library.ts`: catalog search and cover download; throws
    `CatalogError`. Merges duplicate results by title + first author
    (Unicode-aware; a subtitled entry merges only if the plain title is also
    listed).
  - `barcode.ts` / `isbn.ts`: ISBN scanning from a photo with `zxing-wasm`,
    loaded on demand; the `.wasm` is bundled with the app (imported with
    `?url`), not fetched from a CDN. Throws `ScanError`.
  - `shelf-sort.ts`, `stack.ts`, `spine.ts`, `sheet-drag.ts`: the pure
    logic behind shelf ordering, the nightstand stack, spine sizes/colors,
    and swipe-to-close sheets.
  - `dates.ts`: all day/month math is in **local time** and DST-safe; use
    these helpers rather than adding milliseconds.
- **`src/state/`**: `LibraryProvider` loads everything from IndexedDB once
  and exposes it via `useLibrary()` (`library-context.ts`). Every action
  **writes to IndexedDB first and updates React state only if the write
  succeeded**, returning `false` and setting `saveError` (shown as a toast)
  on failure. All saves go through a **save queue** and build on refs
  (`booksRef`, `sessionsRef`, `settingsRef`) holding the data as last
  saved, not on what a screen last rendered, so quick successive edits
  don't overwrite each other. `updateBook` and `updateSettings` therefore
  take patches. Add new mutations to the `Library` interface and use
  `save(write, apply)`, or `enqueue(...)` + `attempt(write, apply)` when the
  write depends on current data.
- **`src/components/`**: screens and UI. `app.tsx` switches between tabs
  (shelf / read / stats) and the add-book flow with plain state; there is no
  router.

### Key behaviors

- **Reading timer survives app close.** `Settings.timer` (`ActiveTimer`) is
  persisted, and elapsed time is always derived from `accumulatedMs` +
  `runningSince` timestamps (`lib/timer.ts`), never from a counting
  interval. `useNow()` re-renders on an interval and on `visibilitychange`.
  On launch, the app opens the Read tab if a timer exists. Tapping Stop
  saves the timer paused _before_ asking where the reader stopped; Cancel
  resumes it only if it had been running.
- **No page totals.** Books track only `currentPage` (the last page
  finished; 0 means "Not started yet") and sessions track pages read.
  Finishing a book is an explicit action, not reaching a page count. Old
  records may carry a stray `pages` field; ignore it.
- **Home screen**: with `STACK_MAX_BOOKS` (5) books or fewer, the shelf tab
  shows a nightstand stack (`book-stack.tsx`), with its own fixed order;
  from 6 books on it shows the bookcase, ordered by `Settings.shelfSort`
  (the sort pill only shows with the bookcase). Both sit in
  `reading-room.tsx`. `shelfSort` is not in backups, and restoring a
  backup keeps the current one.
- **Notes** in the book sheet save shortly after typing stops and on close,
  since iOS can close a sheet without a blur.
- **Covers** are stored as bytes in the book (`cover`) so they show offline;
  if that fails (e.g. CORS), `coverUrl` is kept and the service worker caches
  it (`book-covers` runtime cache in `vite.config.ts`).
- Deleting a book keeps its sessions so stats history is preserved; stats
  code must tolerate sessions whose book no longer exists.

## Conventions

- Prettier: `printWidth: 80`, `singleQuote`, `semi`. Named exports, kebab-case
  file names, `function` declarations at top level.
- TS is `strict` with `noUnusedLocals`/`noUnusedParameters`,
  `verbatimModuleSyntax` (use `import type` for types), and
  `erasableSyntaxOnly` (no enums, namespaces, or parameter properties).
- TSDoc on exported APIs (`@param name - desc`, `@returns`, `@throws`).
  Custom errors subclass `Error` and set `this.name`.
- Styling is a single global `src/index.css` with CSS variables in `:root`
  (cream/wood/sage palette, Fraunces serif + Nunito sans). The room and
  book art are CSS and inline SVG, not images.
- The spine foil colors live in two places: `--gilt` / `--gilt-dark` in
  `src/index.css` and `GILT` / `GILT_DARK` in `lib/spine.ts`. Change them
  together. A test checks that every `SPINE_COLORS` entry gets at least 3:1
  contrast with its foil.
