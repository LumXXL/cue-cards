# Cue Cards — v1 Build Plan

## Goal
A browser-based screenwriting outliner. Scene cards on a board (BOARD view) arranged
into an order that drives a script draft (SCRIPT view). Vanilla HTML/CSS/JS, no
build step, static files deployable to Netlify.

## Architecture rule (non-negotiable)
One ordered array of scene objects, held in memory and mirrored to localStorage, is
the single source of truth. BOARD and SCRIPT both render from it. All mutation goes
through a small set of state functions (`addScene`, `updateScene`, `moveScene`,
`removeScene`, `setConnector`, `addLine`, `updateLine`, `removeLine`) which mutate the
array then call `render()`. Neither view is allowed to keep its own copy of order.

## Data model
```js
Scene = {
  id: string,               // uuid
  text: string,              // card note
  colour: 'manila'|'legal'|'pink'|'blue'|'green',
  placed: boolean,            // in grid vs bank
  connector: 'none'|'but'|'therefore'|'and-then',
  lines: [ { id, type: 'heading'|'action'|'character'|'dialogue'|'parenthetical'|'transition', text } ]
}
```
Order in the array IS grid order for placed cards. Bank cards (placed=false) render
in a separate column, in array order filtered to placed===false.

## Files
- `index.html` — shell, top bar (BOARD/SCRIPT toggle, export/import buttons), two view containers.
- `style.css` — brutalist chrome + paper-toned cards.
- `state.js` — data model, mutators, localStorage load/save, JSON export/import.
- `board.js` — board rendering, drag handle, edit-in-place, colour swatch, connector UI, Sortable wiring.
- `script.js` — script rendering, quick-insert buttons, cycling placeholder, back-links.
- `export.js` — plain text + Fountain formatting.
- `app.js` — view toggle, wiring boot sequence, cross-view link/scroll/highlight.
- Libraries via CDN: SortableJS, Motion One. No bundler.

## Phases

### Phase 1 — Scaffold
- [x] index.html shell with top bar, BOARD/SCRIPT containers, CDN script tags.
- [x] style.css base: reset, monochrome chrome, paper card tones, grid layout, bank column.
- Status: complete

### Phase 2 — State module
- [x] Scene object shape, uuid helper.
- [x] Mutators: addScene, updateScene, removeScene, moveScene(id, newIndex), setPlaced, setColour, setConnector, addLine, updateLine, removeLine, reorderFromDOM.
- [x] localStorage autosave on every mutation; load on boot; seed sample data if empty.
- [x] JSON export (download) / import (file picker, replace state).
- Status: complete

### Phase 3 — Board view
- [x] Render bank column + 4-across grid from state.
- [x] Card template: drag handle (separate from body), colour swatch picker, click-to-edit body (textarea swap), connector "+" control, link icon.
- [x] SortableJS: two lists (bank, grid) with shared group so cards move freely between them; onEnd updates state array order + placed flag.
- [x] Motion One: animate displaced cards on reorder/insert.
- [x] Connector UI: "+" default, click reveals dropdown (but/therefore/and-then) + "x"; hide on first placed card; "and-then" gets red-flag styling.
- Status: complete

### Phase 4 — Script view
- [x] Render one block per scene, in array order (placed cards only — bank scenes have no script presence... decide: only placed cards appear in script). Each block: back-link to card, its lines rendered by type, quick-insert row.
- [x] Quick-insert buttons append a line of given type to that scene; Scene Heading uses cycling placeholder (INT. KITCHEN, DAY / EXT. ROOFTOP, NIGHT / INT. CAR, DUSK) as placeholder text, cycles each time button pressed with no existing heading text.
- [x] Lines are directly editable (contenteditable or input) and persist through state mutators.
Status: complete

### Phase 5 — Cross-view link
- [x] Card link icon: switch to SCRIPT, scroll to block, brief highlight animation (Motion One).
- Status: complete

### Phase 6 — Export
- [x] Copy-to-clipboard plain text of full script.
- [x] Fountain (.fountain) export: scene heading lines as-is (uppercased if not already), character cue lines in caps, parenthetical in parens, transition lines ending "TO:", action/dialogue plain. Trigger file download, zero dependencies.
Status: complete

### Phase 7 — Aesthetic pass
- [x] Use frontend-design skill for visual pass: monochrome brutalist chrome, Inter/mono UI type, heavy hard borders, muted paper card tones, restrained Motion One animation. Cross-check interaction ideas against 21st.dev / motion.dev patterns.
Status: complete

### Phase 8 — Self-test (webapp-testing / Playwright)
- [x] App loads, BOARD visible, bank seeded.
- [x] Drag bank card into grid position 2 → displaces rest.
- [x] Reorder two grid cards → SCRIPT block order matches.
- [x] Edit card note, reload → persists.
- [x] Connector: +, dropdown, therefore, x removes; hidden on card 1; never in SCRIPT.
- [x] Link icon jumps to SCRIPT + scrolls + highlights.
- [x] Fountain export contains correctly formatted heading/character/transition.
- [x] Screenshot BOARD + SCRIPT, review layout.
- [x] Fix failures, re-run until green.
Status: complete

### Phase 9 — Report + roadmap.md
- [x] Write roadmap.md (deferred features, priority order).
- [x] Final report: passed / fixed / deferred.
Status: complete

### Phase 10 — Real file save/open (post-v1)
- [x] `file.js`: New / Open / Save / Save As backed by the File System Access
  API (`showSaveFilePicker`/`showOpenFilePicker`) in Chrome/Edge — Save
  writes straight back to the same file on disk, Ctrl/Cmd+S re-saves
  without a dialog.
- [x] Fallback for Safari/Firefox (no File System Access API): Save
  downloads a `.json` file, Open re-uses the existing hidden
  `<input type=file>` upload flow. Same JSON shape either way.
- [x] Filename + unsaved-changes dot shown in the top bar; `beforeunload`
  warns before closing a tab with unsaved changes.
- [x] Architecture change: `state.js`'s autosave buffer moved from
  `localStorage` to `sessionStorage`. localStorage is shared across every
  tab on the origin, which would let two tabs with two different files
  open stomp on each other's crash-recovery buffer; sessionStorage is
  per-tab, so **one open file = one browser tab**, cleanly, with no new
  multi-document state model needed.
- [x] Deliberately did not build an in-app multi-file/tab switcher —
  would mean state.js juggling several scene arrays at once. One tab per
  file is simpler and fits the existing single-source-of-truth array.
Status: complete

## Errors Encountered
| Error | Attempt | Resolution |
|-------|---------|------------|
| Script quick-insert focus race (requestAnimationFrame) | 1 | Render is synchronous already; dropped rAF, focus immediately after state mutation |
| SortableJS drag didn't respond to synthetic pointer events | 1 | Set `forceFallback: true` on both Sortable instances |
| Two `<main>` landmarks confused text-extraction tooling | 1 | Changed to one `<main>` wrapping two `<section>` views |
