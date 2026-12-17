# Decision log

Short records of why things are the way they are. One entry per decision.

## 001 – Vite + React 19 SPA

**Context:** No backend, no routing, no SEO. Needs fast iteration and a static deploy.
**Decision:** Vite `react-ts` template.
**Rejected:** Next.js (server features we don't need), Create React App (deprecated).
**Trade-off:** None meaningful at this scale.

## 002 – Maximum TypeScript strictness

**Context:** The brief grades type safety.
**Decision:** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`.
**Rejected:** Default strictness.
**Trade-off:** A few more `!` / `?.` at array accesses, each one now a conscious decision.

## 003 – Two models: raw (file) and editor (typed union)

**Context:** The file stores every block as `{ type, text }`; buttons are `"Label|URL"`.
**Decision:** Parse once into a discriminated union (`Block`) with typed `props`; one serializer
converts back. UI code never splits strings.
**Rejected:** Editing the raw shape directly (string parsing scattered across components).
**Trade-off:** Two representations to keep in step; guarded by a round-trip test on all sample data.

## 004 – Zod with strict + lenient passes

**Context:** Imported JSON is untrusted and may be incomplete.
**Decision:** One schema definition built two ways. Strict errors become user-facing warnings;
the lenient version fills defaults so the template still loads. Blocks are repaired one by one.
Types come from `z.infer`, so runtime checks and compile-time types cannot drift.
**Rejected:** Hand-written `if` checks; TS types alone (gone at runtime).
**Trade-off:** Slightly more complex schema file.

## 005 – Lossless export

**Context:** Exported JSON must match the supplied structure.
**Decision:** Keep original key order, keep unknown keys and unknown block types, keep MongoDB
extended JSON (`$date`, `$numberLong`). Saving bumps `version` and sets `updatedAt`.
**Rejected:** Re-shaping into "clean" JSON.
**Trade-off:** `keyOrder` stored alongside each template.

## 006 – Image alt text encoded as `URL|alt`

**Context:** The schema has no alt field; the brief asks for alt "if supported".
**Decision:** Borrow the button convention. Images without alt export unchanged.
**Rejected:** Adding a new JSON field (would change the schema).
**Trade-off:** A backend reading the file must know the convention (documented in README).

## 007 – HTML → blocks with a rawHtml fallback

**Context:** Code-mode edits must update block state, not just the preview.
**Decision:** Render with `data-block` markers; parse back with `DOMParser`. Anything not
recognised becomes a rawHtml block, so nothing is lost. Ids are reused by position.
**Rejected:** Read-only code view; regex parsing.
**Trade-off:** Hand-written markup that isn't a known block is no longer editable via the inspector.

## 008 – Three layers of HTML safety

**Context:** rawHtml and CSS are user-provided.
**Decision:** DOMPurify (strip), sandboxed iframe without `allow-scripts` (isolate), CSP
`default-src 'none'` in the preview document (block). CSS is filtered for `@import`,
`</style>` break-outs and legacy script vectors.
**Rejected:** Regex sanitizing; `dangerouslySetInnerHTML` in the app DOM.
**Trade-off:** Some markup is removed; the UI will show a "removed" count per block.

## 009 – One Zustand store, Immer for updates, zundo for undo/redo

**Context:** Visual editor, inspector, preview and export must always agree; undo/redo wanted.
**Decision:** One store holds all templates. Components read slices with selectors and change
data only through typed actions. Immer lets actions "mutate" a draft while producing immutable
state with structural sharing (unchanged blocks keep their identity, so `React.memo` skips them).
zundo records snapshots of `templates` only, so selection and theme changes are not undo steps.
**Rejected:** Redux Toolkit (more ceremony for one screen), React Context (every consumer
re-renders on any change), per-panel local state (sync bugs).
**Trade-off:** Snapshot history uses more memory than command-based undo; capped at 100 steps.

## 010 – Undo grouping by field, not by time

**Context:** Typing "Hello" fires 5 updates; users expect one undo step.
**Decision:** Text-editing actions pass a group key (e.g. `props:<blockId>:text`). Consecutive
updates with the same key within 1 s merge. Structural actions (add/move/delete) never merge.
**Rejected:** Pure time-based throttling: it merged unrelated actions done quickly in a row.
**Trade-off:** A module-level "pending group" variable; documented and tested.

## 011 – Canvas renders React blocks with scoped CSS; preview is a sandboxed iframe

**Context:** The canvas needs selection outlines, toolbars and drag handles; the preview must be
exact and isolated.
**Decision:** Canvas renders each block as React elements using the same tags/classes as the
exporter. The template CSS is parsed with the browser's `CSSStyleSheet` and every selector is
prefixed with `.mc-email` (`body` → `.mc-email`), so it can't restyle the editor. rawHtml blocks
on the canvas get their own small sandboxed iframes, so user HTML never enters the app DOM.
The preview pane is the real export HTML in a sandboxed iframe, updated in place (no reload
flicker, scroll kept).
**Rejected:** Canvas inside one big iframe (hard to drag between frames); raw CSS injection.
**Trade-off:** Two renderers (React canvas + HTML string) must match; both use the same class
names, and the preview is the source of truth for "what gets sent".

## 012 – dnd-kit with a computed insert line for palette drags

**Context:** Two drag types: palette → canvas (create) and block → block (reorder).
**Decision:** One `DndContext`. Reorder uses dnd-kit's sortable preset (animated). Palette drags
compute "before/after the block under the pointer" and draw a drop line. 4 px activation
distance keeps clicks working. Keyboard sensor + screen-reader announcements for accessibility.
**Rejected:** react-beautiful-dnd (archived), native HTML5 drag (no keyboard/touch support).
**Trade-off:** Some custom code for the palette insert index.

## 013 – Autosave to localStorage, re-validated on load

**Context:** No backend, but work must survive a refresh.
**Decision:** Debounced save of templates in the export format; on startup they go through the
same `parseTemplates` validation as an imported file. ⌘S / Export "commit" a version (bump
`version`, set `updatedAt`) only for templates edited since the last save.
**Rejected:** IndexedDB (overkill for small JSON).
**Trade-off:** ~5 MB storage limit; large data-URL images could hit it (handled silently).

## 014 – A guided four-step flow instead of an all-tools-at-once editor

**Context:** Feedback: the first UI looked like every other editor and showed too much at once.
**Decision:** Write → Style → Review → Export. Each step shows only its tools; a "next step"
bar at the bottom always says what to do next. Steps are free to jump between (⌘1–4).
**Rejected:** Three fixed panels (palette | canvas | inspector) visible all the time.
**Trade-off:** Power users switch steps to reach code; shortcuts keep that fast.

## 015 – Contextual UI: tools appear where and when they're needed

**Decision:** Slim block dock (drag or click). A "+" between blocks opens a block picker, so
adding never requires dragging. Block settings slide in only when a block is selected.
Move/copy/remove sit in a rail just outside the email so they never cover content.
Double-click edits text in place.
**Trade-off:** Discoverability of hidden controls is handled by hover cues, tooltips and the
empty state's suggestions.

## 016 – Inline editing with an uncontrolled contentEditable

**Context:** Re-rendering a contentEditable while typing resets the caret.
**Decision:** On double-click we render a `contentEditable="plaintext-only"` span, set its
text once, and only read from it. Each keystroke still updates the store (grouped into one undo
step), so inspector, preview and code follow live. Plain text only: no HTML can be typed in.
**Trade-off:** No bold/italic formatting inside text blocks (the JSON stores plain text anyway).

## 017 – Code editor sync: single writer, derived value

**Decision:** CSS is edited directly (1:1 with `styles`). HTML is derived from blocks; while the
HTML editor has focus it shows the user's draft and is the only writer (parsed back into
blocks 300 ms after a pause). Unfocused, it shows the HTML derived from the blocks, computed
during render rather than copied in an effect. Unmatched markup becomes Raw HTML blocks,
and the footer says how many.
**Rejected:** Two-way binding with effects (feedback loops, cursor jumps).

## 018 – Pre-send checks as a pure function

**Decision:** `core/checks.ts` turns a template into findings (local-only images, missing
links, empty text, missing alt text, removed unsafe HTML, placeholders without sample values).
Each finding links to its block. Pure, so it is unit-tested without a browser.

## 019 – Visual identity: ink on paper

**Decision:** Fog-blue desk, white paper, indigo ink, one violet accent for actions, stamp-amber
only for personalisation. Bricolage Grotesque for headings, Figtree for UI, JetBrains Mono only
in code. One orchestrated motion (the sheet settling onto the desk); everything else responds
to the user. Light and dark themes from the same tokens; reduced motion respected.
**Rejected:** The first draft's cream + sage palette (reads as a generic AI-generated look).

## 020 – One Design screen: visual style controls + a Visual/Code switch

**Context:** Feedback: a separate Style step that only offered raw CSS/HTML made people leave
the editor (and write code) just to change a colour.
**Decision:** Steps are now Design → Review → Export. The Design screen holds everything about
the email: blocks, block settings, and an "Email style" panel (colours, font, sizes, alignment,
button roundness, five starting looks). A Visual/Code switch on the same screen shows the
HTML and CSS stacked beside the same live email. This still meets the brief's "HTML/CSS
editing mode", without a context switch.
**How the controls stay in sync with code:** they keep no state. Each reads a declaration from
the template CSS and writes it back with `setDeclaration` (core/cssEdit.ts), which changes only
that one declaration and leaves the rest of the stylesheet untouched. Controls, CSS editor,
canvas and preview therefore always agree. Tested in cssEdit.test.ts.
**Trade-off:** Controls target the class names the blocks use (body, h1, p, a.button). Styles
written for other selectors are edited in Code mode.

## 021 – Canvas zoom with "Fit" as the default

**Context:** On a laptop with display scaling (e.g. 1536×700 CSS px) the email ran below the
fold and the block dock was cut off.
**Decision:** The canvas opens at "Fit": the largest zoom (40–100%) at which the whole sheet is
visible, recalculated with a ResizeObserver when the window or the email changes. Zoom in/out
in steps (⌘+ / ⌘− / ⌘0 for Fit). Implemented with the CSS `zoom` property, not
`transform: scale`, so layout and scrollbars follow the zoomed size. dnd-kit reports movement
in screen pixels, so sortable translates are divided by the zoom; the selection rail lives
outside the zoomed element so its buttons stay full size. The UI was also tightened (56px top
bar, smaller dock tiles, denser style panel) so everything fits on ~650px-tall screens.
**Trade-off:** Very long emails stop at 40% and scroll, to keep text legible.

## 022 – Small screens get their own layout, and accessibility is tested

**Decision:** Below 768px the Design step becomes one column: the email full width, an action
bar (Add, Style, Code) and bottom sheets. Review stacks; the top bar wraps to two rows.
Accessibility: axe-core scan in both themes on every step (end-to-end tests), fields use a
real `<label for>` with hints linked by `aria-describedby`, step buttons announce
"Review, step 2 of 3", contrast raised to AA for small text.

## 023 – One inspector column instead of swapping panels

**Context:** Feedback: when a block was selected its settings replaced Email style, and people
didn't realise they had to press the close button to get the style controls back.
**Decision:** The right panel is one scrolling column: the selected block's settings at the
top (or a "Click any part of the email" hint when nothing is selected), Email style always
below. Selecting a block scrolls the panel to the top so its settings are in view. Nothing
needs closing. Small screens keep bottom sheets, where space is too tight for both.
**Trade-off:** With a block selected, the style controls start lower down; they are one scroll
away rather than one hidden click away.

## 024 – Export is a dialog, not a step; the next-step bar never scrolls away

**Context:** Feedback: Export as a third step felt like a separate page you had to travel to, and
on Review the "Continue" bar scrolled up with the previews.
**Decision:** Two steps (Design, Review). Export is a primary button in the top bar (and ⇧⌘E)
that opens a dialog with the same options, so it's reachable from anywhere. On Review the
next-step bar's button becomes "Export" and opens the same dialog. The bar is now a sibling of
the scrolling area instead of inside it, so it stays in place while the previews scroll.

## 025 – Email-ready HTML: tables + own CSS inliner

**Context:** Bonus item "email-client compatibility through table-based rendering or inlined CSS".
Gmail and Outlook ignore or strip <style> blocks in many cases; Outlook only lays out tables.
**Decision:** A separate renderer (`core/emailHtml.ts`) wraps the blocks in an outer full-width
table (background) and an inner 600px table (content), then inlines the CSS with a small inliner
(`core/inlineCss.ts`) that uses the browser's own CSS parser and selector engine. Order matches the
browser cascade: specificity, then source order, the element's own style attribute, and
`!important`. @media and :hover rules stay in a <style> block. The body background is copied onto
the outer table (and `bgcolor` for Outlook). Placeholders stay as {{firstName}} for the email
platform to fill. Unit-tested in `emailHtml.test.ts`.
**Rejected:** the `juice` library: Node-oriented, heavier, and a small inliner is easy to explain.
**Trade-off:** Shorthand vs longhand overlaps (e.g. `padding` then `padding-top`) are resolved per
property name, not per expanded longhand; fine for template CSS like the samples.

## 026 – Version history as a separate store

**Decision:** Snapshots (in export format) are kept for every template's original and every
saved version (version number goes up on ⌘S or export), up to 25 per template, persisted next to
the templates. A subscription to the editor store records them, so save logic doesn't know about
history. Restoring copies content (blocks, styles, name, details) as a normal undoable edit and
keeps the id, version counter and creation dates; the next save records it as a new version, so
nothing is overwritten. History dialog: list, live preview, restore.

## 027 – Inline rich text stored as allow-listed inline HTML

**Context:** Bonus item "inline rich-text editing"; the schema stores paragraph text as a string.
**Decision:** Paragraph and column text may contain only b, i, u, a[href] and line breaks.
Plain text stays plain (so existing templates export unchanged; tested), formatted text is stored
as that small HTML subset. Everything is sanitized on the way in (canvas, code editor, import) and
out (render) with a strict DOMPurify allow-list, links through `safeUrl`. Canvas editing uses a
contentEditable with a format bar (Bold, Italic, Underline, Link, Clear; ⌘B/⌘I/⌘U); paste is plain
text. Headlines and button labels stay plain text.
**Trade-off:** Uses `document.execCommand`, which is deprecated but still supported by every
browser and is what most lightweight editors use; a full editor (TipTap/ProseMirror) would be
heavier than this need. A literal "<b>" typed in a paragraph is treated as formatting.
