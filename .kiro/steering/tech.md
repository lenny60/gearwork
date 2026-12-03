---
inclusion: always
---

# Tech conventions

## Stack
- Zero runtime and zero dev dependencies. Plain ES modules served as static files (GitHub Pages). No bundler, no framework.
- Types via JSDoc, checked with `tsc --noEmit` using `jsconfig.json` (`checkJs: true`, `strict: true`).
- Tests use Node's built-in runner: `node --test`. Property-based tests use the tiny seeded harness in `test/pbt.js` (no fast-check, because the project must install with nothing).

## Layout
- `src/math/` pure functions only: no DOM, no globals, no randomness. Everything here must be unit- and property-tested.
- `src/geom/` pure geometry (gear outlines, train layout, rotation). No DOM.
- `src/export/` builds SVG strings. No DOM.
- `src/ui/` is the only place allowed to touch `document` or `window`.

## Code style
- Small named exports, no default exports, no classes unless state is unavoidable.
- Units in names: `periodDays`, `moduleMm`, `angleRad`. Never mix degrees and radians silently.
- Fractions are `{ p, q }` with integers in lowest terms and `q > 0`.
- Throw `RangeError` with a human-readable message on invalid input at module boundaries; the UI shows the message.
- Run `npm test` and `npm run typecheck` before declaring any task done.
