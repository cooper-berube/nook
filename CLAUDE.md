# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

nook is an offline-first reading-tracker PWA (React 19 + TypeScript + Vite),
designed for phones. There is no backend: all data lives in the browser's
IndexedDB. The only network calls are Open Library (book search and covers).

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
    timer, restore backup) go in a single transaction. `withDb` retries once
    with a fresh connection because iOS drops connections in the background.
    Changing the schema means bumping the version passed to `openDB` and
    adding an upgrade step.
  - `types.ts`: the data model (`Book`, `Session`, `ActiveTimer`,
    `Settings`).
  - `backup.ts`: JSON export/import with covers as data URLs; validates
    input and throws `BackupFormatError`. Has its own `BACKUP_VERSION`.
  - `open-library.ts`: catalog search and cover download; throws
    `CatalogError`.
  - `dates.ts`: all day/month math is in **local time** and DST-safe; use
    these helpers rather than adding milliseconds.
- **`src/state/`**: `LibraryProvider` loads everything from IndexedDB once
  and exposes it via `useLibrary()` (`library-context.ts`). Every action
  **writes to IndexedDB first and updates React state only if the write
  succeeded**, returning `false` and setting `saveError` (shown as a toast)
  on failure. Add new mutations to the `Library` interface and follow the
  same `save(write, apply)` pattern.
- **`src/components/`**: screens and UI. `app.tsx` switches between tabs
  (shelf / read / stats) and the add-book flow with plain state; there is no
  router.

### Key behaviors

- **Reading timer survives app close.** `Settings.timer` (`ActiveTimer`) is
  persisted, and elapsed time is always derived from `accumulatedMs` +
  `runningSince` timestamps (`lib/timer.ts`), never from a counting
  interval. `useNow()` re-renders on an interval and on `visibilitychange`.
  On launch, the app opens the Read tab if a timer exists.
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
  (cream/wood/sage palette, Fraunces serif + Nunito sans).
