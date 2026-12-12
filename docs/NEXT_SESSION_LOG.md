# Next Session Log

## Current State (18 Jun 2026 -- Inline Script Cleanup Complete)

### Completed This Session
1. **pomodoro.html**: Removed stale inline `<script>` block (300+ lines duplicating `src/js/pages/pomodoro.js`). File reduced from 356 to 57 lines.
2. **pdf.html**: Verified clean -- no stale inline scripts remained.
3. **vocabulary.html**: Removed inline `VOCAB_SOURCES` definition (30 lines) and replaced with `<script src="../js/modules/vocab-sources.js">`. The module now uses dynamic `baseVocabPath()` resolution so it works from any page.
4. **src/js/modules/vocab-sources.js**: Refactored paths to use `baseVocabPath()` (detects `src/pages/` in URL), added missing `vocab_new.json` source (406 entries).

### Verified Clean Pages (no stale inline/duplicate scripts)
- `src/pages/pomodoro.html`
- `src/pages/pdf.html`
- `src/pages/vocabulary.html`

### Pages with Self-Contained Inline Scripts (no external page JS)
These pages have inline logic but NO corresponding external page JS files, so there's no duplication:
- `src/pages/todolist.html` (~350 lines inline, kanban board logic)
- `src/pages/personal.html` (~? lines inline, vault password logic)
- `src/pages/math-summary.html` (inline content, no page JS)
- `src/pages/math-viz.html` (inline Three.js setup + external math-visualizer.js)

### Placeholder Files (no-op / empty)
- `src/js/main.js`
- `src/js/modules/modal.js`
- `src/js/modules/navbar.js`
- `src/css/base/variables.css`
- `src/js/pages/about.js` (placeholder)
- `src/js/pages/contact.js` (placeholder)

## Pending Tasks
1. **Test all pages via a local HTTP server** -- `fetch()` will fail from `file:///` protocol. Use `npx http-server ./src` or Python `http.server`.
2. **Confirm root `index.html` is the canonical homepage** -- it references `/_sdk/element_sdk.js` and `/_sdk/data_sdk.js` which return 404. Decide whether to keep these SDK references or stub them.
3. **Review `db/vocab__.json`** -- contains 3 garbage entries (malformed data artifact from vocab splitting). Not referenced anywhere, but may be worth deleting.
4. **Consider extracting self-contained inline scripts** (todolist, personal, math-summary) into `src/js/pages/` files for consistency.
5. **Update `docs/MIGRATION_LOG.md`** with this session's changes if needed.

## Known Issues
- `index.html` (root) and `referenced.html` both load `/_sdk/element_sdk.js` and `/_sdk/data_sdk.js` -- these 404 unless an SDK server is running.
- `src/scripts/node/tailwind-config.js` uses `localStorage` before Tailwind loads.
- Vocab path resolution uses `window.location.pathname.includes('/src/pages/')` which works when served from a subfolder -- verify on deployment.
