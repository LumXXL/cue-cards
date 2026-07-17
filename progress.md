# Cue Cards — Progress Log

## 2026-07-10
- Wrote plan.md (v1 build plan) and roadmap.md (deferred features) per spec.
- Built all v1 files: index.html, style.css, state.js, board.js, script.js, export.js, app.js.
- Fixed during manual testing:
  - script.js quick-insert focus used requestAnimationFrame after a synchronous render — race condition risk with zero benefit (render already synchronous), removed rAF and focus immediately.
  - board.js Sortable was left on default native HTML5 drag-and-drop, which synthetic mouse/pointer events (browser automation, and some trackpads) can't reliably trigger; switched to `forceFallback: true` + `fallbackTolerance: 2` for consistent pointer-based dragging.
  - index.html had two `<main>` landmarks (one per view) — invalid semantics and confused text-extraction tooling; changed to one `<main>` wrapping two `<section>` views.
- Frontend-design pass: corkboard dot-grid texture on board panels, deterministic per-card tilt (hash of scene id) with hover/focus straighten-and-lift, sharper connector/button states. Kept monochrome brutalist chrome per brief.
- Playwright self-test suite (scripts/test_cuecards.py, run from scratchpad): 9/9 checks passed — load+seed, drag-insert-displace, reorder mirrors to SCRIPT, edit persists via localStorage, connector lifecycle + first-card hidden, no connector leak into SCRIPT, link-icon jump+flash, Fountain export formatting, screenshots reviewed (no layout issues found).
- All v1 phases complete.

## 2026-07-17
- Follow-up fixes from user feedback: killed CSS transition during Sortable
  drag (was causing "resistance"), new cards now land in the grid not the
  bank, drag-handle no longer overlaps link/delete icons (moved into normal
  flex flow instead of absolute positioning), cards switched to
  `aspect-ratio: 1/1` and are bigger.
- Removed demo seed data — board now boots empty.
- Committed and pushed initial v1 to https://github.com/LumXXL/cue-cards.
- Added real file save/open (file.js): File System Access API in
  Chrome/Edge with a download/upload fallback elsewhere. Moved the
  autosave buffer from localStorage to sessionStorage so multiple tabs
  (multiple open files) don't clobber each other. Playwright-tested both
  the mocked-API path and the fallback path (13/13 passed), full
  regression suite re-run clean (10/10).
