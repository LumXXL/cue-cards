# Cue Cards — Roadmap (deferred, in priority order)

Not built in v1. Ordered by priority for what comes next.

1. **Styled .docx export** — use the `docx` library so Google Docs opens it with
   screenplay formatting intact (scene headings, character cues, dialogue indents,
   parentheticals, transitions). Top priority for the destructive-editing phase —
   once a writer starts rewriting prose in the exported doc, the loose in-app format
   is no longer enough.
2. **Horizontal "one card at a time" board view** — an alternate board mode that
   scrolls through cards one at a time left-to-right instead of the 4-across grid.
3. **Proper screenplay-formatting toggle** — faithful Fountain-style layout rendered
   directly in-app (courier, margins, page-like block spacing), not just on export.
4. **Additional export targets** — PDF, Final Draft (.fdx), or others as needed.
5. **Remember last-opened file across reloads** — persist the File System Access
   API file handle in IndexedDB (it's a storable object) so reloading a tab
   reconnects to the same file instead of needing Save As again. Only matters
   in Chrome/Edge; Safari/Firefox have no handle to persist.
6. **"Recent files" list** — same IndexedDB handle storage, surfaced as a
   quick-open list instead of always going through the OS file picker.
