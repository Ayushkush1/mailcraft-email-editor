# Mailcraft

A drag-and-drop email template editor in React and TypeScript. Load a template from the
supplied JSON or start a new one, edit it visually or in HTML and CSS, check it on desktop and
phone, and export it back to the same JSON structure.

![Design step](docs/screenshots/1-design-email-style.png)

**Live demo:** [mailcraft-email-editor.vercel.app](https://mailcraft-email-editor.vercel.app) · 
**Demo video:** [Watch on Google Drive](https://drive.google.com/file/d/1SZmaxoBz2O60WLdIpSbGnIlo2_sJ0BzA/view?usp=sharing)

## Contents

- [Run it](#run-it)
- [What it does](#what-it-does)
- [Architecture](#architecture)
- [How blocks map to the JSON](#how-blocks-map-to-the-json)
- [How visual editing, code editing and preview stay in sync](#how-visual-editing-code-editing-and-preview-stay-in-sync)
- [Creating a new template](#creating-a-new-template)
- [Malformed or incomplete JSON](#malformed-or-incomplete-json)
- [Security: user HTML and CSS](#security-user-html-and-css)
- [Testing](#testing)
- [Limitations and trade-offs](#limitations-and-trade-offs)

## Run it

Requires Node 20 or newer.

```bash
npm install
npm run dev          # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type-check (strict) and production build into `dist/` |
| `npm test` | 52 unit tests (Vitest) |
| `npm run test:e2e` | 14 end-to-end tests: the 7 demo flows, security, accessibility (Playwright). First time: `npx playwright install chromium` |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | oxlint |

**The supplied JSON** is at `src/data/user_templates.json` and loads automatically on first
open. Any file with the same shape can be added from the template menu, **Import**. Work is
autosaved in the browser (localStorage); to start again from the sample file, clear the site's
storage.

All source files are TypeScript (`.ts`/`.tsx`), including config and tests.

## What it does

The editor is a guided flow of two steps, Design and Review. Each step shows only the tools it
needs, and a bar at the bottom always names the next move. **Export** is a button in the top bar
that opens a dialog from anywhere.

| Step | What you do |
| --- | --- |
| **1. Design** | Build the email and set its look on one screen. Drag blocks from the dock, or press **+** between blocks. Double-click text to edit it in place. The right panel shows the selected block's settings at the top and **Email style** (colours, font, sizes, button shape) below, together in one column. Switch to **Code** to edit the HTML and CSS beside the same live email. Zoom in, out, or **Fit** the whole email to the screen. |
| **2. Review** | See the email on a desktop screen and a phone side by side, set a sample name for `{{firstName}}`, and go through a **Before you send** checklist (local-only images, buttons without links, empty text, missing alt text, removed unsafe HTML). Each item takes you to the block. |
| **Export** (top bar, any time) | A dialog: download this template or all templates as JSON in the original structure, or get **email-ready HTML** (table layout, CSS inlined for Gmail and Outlook) to copy or download. See exactly what will be downloaded first. |

Also: **inline rich text** (bold, italic, underline, links) in paragraphs and columns, **version
history** with preview and restore, undo/redo for every edit, duplicate, keyboard shortcuts,
template search, image upload, `{{firstName}}` preview, light and dark themes, and a layout for
phones.

| | |
| --- | --- |
| ![Block selected](docs/screenshots/2-design-block-selected.png) | ![Code mode](docs/screenshots/3-design-code-mode.png) |
| ![Review](docs/screenshots/4-review.png) | ![Export](docs/screenshots/5-export.png) |
| ![New template](docs/screenshots/6-new-template.png) | ![Dark mode](docs/screenshots/7-dark-mode.png) |
| ![Rich text](docs/screenshots/9-rich-text.png) | ![Version history](docs/screenshots/10-history.png) |

**Keyboard:** ⌘/Ctrl+1–2 steps, ⇧⌘E export, ⌘Z / ⇧⌘Z undo/redo, ⌘D duplicate, Delete remove, ↑/↓ select,
⌥↑/⌥↓ move, ⌘S save a version, ⌘+ / ⌘− / ⌘0 zoom and fit, Esc deselect.

## Architecture

One store holds every template. Everything on screen and everything exported is computed from
it, and every change goes through a typed action. Nothing keeps its own copy of a template, so
the views cannot disagree.

```mermaid
flowchart LR
  file[(user_templates.json<br/>or imported file)] -->|parseTemplates<br/>Zod, per template| store
  subgraph writers [Ways to edit]
    canvas[Canvas<br/>drag, drop, inline text]
    panel[Block settings<br/>+ Email style]
    code[Code mode<br/>HTML + CSS]
  end
  canvas -->|typed actions| store
  panel -->|typed actions<br/>setDeclaration for CSS| store
  code -->|parseHtmlBlocks / setStyles| store
  store[(Editor store<br/>Zustand + Immer<br/>zundo undo history)]
  store -->|renderEmailHtml + DOMPurify| preview[Sandboxed preview<br/>desktop + phone]
  store -->|scopeCss + React| canvas
  store -->|runChecks| checks[Before you send]
  store -->|serializeTemplate| out[(Exported JSON<br/>+ localStorage autosave)]
```

**Layers**

```
src/
  core/        pure TypeScript, no React; every file unit-tested
    types.ts         Block union, EditorTemplate, import issues
    schema.ts        Zod schemas (strict + lenient); raw types inferred from them
    blocks.ts        { type, text } <-> typed blocks; defaults for new blocks
    parse.ts         import: JSON -> templates + issues
    serialize.ts     export: templates -> original JSON shape and key order
    render.ts        blocks + CSS -> email HTML (with data-block markers)
    htmlToBlocks.ts  code mode: HTML -> blocks
    cssEdit.ts       read/write one CSS declaration (Email style controls)
    richText.ts      allow-listed inline formatting for paragraphs and columns
    emailHtml.ts     email-ready HTML: table layout + inlined CSS
    inlineCss.ts     CSS inliner (cascade order, !important, @media kept)
    sanitize.ts      DOMPurify config, CSS filter, safe URLs
    checks.ts        Review checklist
    factory.ts       new templates and starters
  store/       Zustand store and autosave
  features/    UI by feature: design, canvas, dnd, review, export, templates, topbar, shell
  components/  shared UI primitives
  lib/         CSS scoping, CSS tidy-up, media queries, downloads
e2e/           Playwright tests
```

**Key decisions** (each explained in [`DECISIONS.md`](DECISIONS.md), 27 entries):

| Decision | Why |
| --- | --- |
| Vite + React 19 SPA, TypeScript 7 in strict mode (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) | No server features needed; strictest type checking. |
| Blocks as a discriminated union (`{ type: 'button', props: { label, url } }`) | TypeScript narrows `props` by `type`, so impossible states can't be written. An exhaustive `switch` with `assertNever` fails to compile if a block type is forgotten. |
| Zod schemas, runtime types inferred from them | Imported JSON is untrusted; one definition gives both the validator and the type. |
| Zustand + Immer + zundo | One typed store with little boilerplate; Immer keeps unchanged blocks identical so React skips them; zundo gives undo/redo by snapshots. Typing in one field is grouped into one undo step. |
| dnd-kit | Maintained, keyboard and screen-reader support built in. react-beautiful-dnd is archived. |
| Canvas = React with the template CSS scoped to `.mc-email`; preview = sandboxed iframe | The canvas needs selection outlines and inline editing; the template CSS is parsed with the browser's `CSSStyleSheet` and every selector prefixed, so it styles the email but never the editor. The preview is the exact export HTML in isolation. |
| CodeMirror 6 | Much lighter than Monaco and themeable with the app's tokens. |
| CSS `zoom` for the canvas | Layout and scrollbars follow the zoomed size (unlike `transform: scale`); drag offsets are divided by the zoom so blocks stay under the pointer. |

## How blocks map to the JSON

Each block in the file is a flat `{ "type": string, "text": string }`. On import, `text` is
parsed once into typed `props`; on export, the same rules run in reverse. UI code never splits
strings.

| JSON `type` | `text` holds | Editor props | Rendered as (class names match the sample CSS) |
| --- | --- | --- | --- |
| `header` | headline | `{ text }` | `<h1>` |
| `paragraph` | text; `\n` kept; optional inline `<b> <i> <u> <a>` | `{ text }` | `<p>`, newlines as `<br>` |
| `image` | URL, or `URL\|alt text` | `{ src, alt }` | `<img>` |
| `button` | `Label\|URL` | `{ label, url }` | `<a class="button">` in a centred wrapper |
| `divider` | empty | none | `<div class="divider">` |
| `column` | text (inline formatting as for paragraph) | `{ text }` | consecutive columns share one `<table class="columns">` row of `<td class="column">` |
| `rawHtml` | HTML | `{ html }` | sanitized HTML |
| anything else | kept as-is | `{ originalType, text }` | placeholder on the canvas, exported unchanged |

- Buttons split on the **last** `|`, so a label may contain a pipe.
- The schema has no alt field. Alt text is stored as `URL|alt`, following the button
  convention; images without alt text export exactly as they came in.
- Template-level fields (`_id`, `name`, `metadata`, `assetId`, `_class`, and any unknown keys)
  are kept untouched. The original **key order** is preserved, and the MongoDB extended JSON
  format (`{"$date": …}`, `{"$numberLong": …}`) is kept. Saving or exporting edited templates
  increases `version` by 1 and sets `updatedAt`.
- A test imports and re-exports all ten sample templates and checks the output is
  **byte-identical** to the input.

## How visual editing, code editing and preview stay in sync

There is one source of truth (the store) and every view is derived from it. The rules for the
code editors:

```mermaid
sequenceDiagram
  participant U as You
  participant H as HTML editor
  participant S as Store
  participant C as Canvas + preview
  U->>H: type
  Note over H: while focused, the editor is<br/>the only writer (cursor never jumps)
  H->>S: after a 300 ms pause:<br/>parseHtmlBlocks → setBlocks
  S->>C: re-render from blocks
  U->>H: leave the editor
  S->>H: shows HTML derived from the blocks again
```

- **Visual → everything.** The canvas, block settings and inline editing dispatch typed actions
  (`addBlock`, `moveBlock`, `updateBlockProps`…). The canvas, preview, HTML view and export
  all re-derive.
- **HTML → blocks.** Rendered HTML has one top-level element per block, marked
  `data-block="<type>"`. Edited HTML is parsed with `DOMParser`: markers first, then tags
  (`h1`–`h6`, `p`, `img`, `a.button`, `hr`/`.divider`, `table.columns`). **Anything
  unrecognised becomes a Raw HTML block**, so nothing typed is lost; the panel says how many
  parts were kept that way. Block ids are reused by position so the selection stays put.
- **CSS ↔ style controls.** The template's `styles` string is the only copy of the styles. The
  Email style controls hold no state: each reads one declaration with `getDeclaration` and
  writes it back with `setDeclaration`, changing only that declaration. So controls, CSS
  editor, canvas and preview always agree.
- **Undo/redo** covers every mode because every mode writes to the same store. Repeated edits to
  the same field within a second are one undo step; adding, moving and removing are always
  their own step.
- **Preview** rewrites its iframe document in place (debounced 120 ms) instead of reloading,
  so it doesn't flicker or lose its scroll position.

## Creating a new template

Template menu → **New** opens a dialog with three starters (Blank, Newsletter, Announcement),
each with a live thumbnail, and fields for name, description, category and tags.
`core/factory.ts` creates a template with every field the JSON schema expects:

- `_id`: `tpl_` + a random id; `status`: `DRAFT`; `version`: `{ "$numberLong": "1" }`
- `orgId`, `folderId`, `metadata.ownership`, `createdBy` from the current user (fixed values
  here, since there is no sign-in)
- `createdAt`, `updatedAt`, `metadata.createdAt/updatedAt` set to now, in `$date` format
- `blocks` from the starter, `styles` from a readable default stylesheet using the same class
  names as the samples
- The same key order as the sample templates, so new and existing templates export identically

A test creates a template, exports it, and re-imports it with no issues.

## Malformed or incomplete JSON

Import never crashes and never blocks good data:

1. Files over 5 MB, invalid JSON, or a root that isn't an array/object → one clear error, nothing changes.
2. Each template is validated **on its own** with a strict Zod schema. Its problems become warnings.
3. A lenient version of the same schema fills in defaults (e.g. missing `description` → `""`,
   missing `_id` → a new one), so the template still loads.
4. Blocks are repaired one by one: missing text → `""`; no valid type → removed with a warning.
5. A template that isn't an object at all is skipped; the others load.
6. `__proto__`/`constructor` keys are dropped while parsing.

The result is shown as a toast, e.g. "Added 9 templates. 1 skipped, 2 small problems fixed".
Autosaved data goes through the same validation when the app starts.

## Security: user HTML and CSS

User HTML never runs in the editor's own page, and three independent layers stop scripts:

1. **DOMPurify** on every render (not just on import) removes `script`, `iframe`, `object`,
   `embed`, `form`, inputs, `meta`, `link`, `base`, `style`, all `on*` attributes and
   `javascript:` URLs. Links get `target="_blank" rel="noopener noreferrer"`. The editor
   shows "N unsafe parts removed" on the block.
2. **Sandboxed iframes** for the preview and for Raw HTML blocks on the canvas:
   `sandbox="allow-same-origin"` without `allow-scripts`. (`allow-same-origin` is only unsafe
   together with `allow-scripts`; here it lets the editor measure the content height.)
3. **Content Security Policy** inside every preview document:
   `default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline'; font-src https: data:`.

Template CSS is applied only inside the iframe, or on the canvas with every selector prefixed by
`.mc-email`, so it can't restyle the editor. `@import`, `</style>` break-outs, `expression()`,
`behavior` and `url(javascript:…)` are removed. Button links pass through `safeUrl` (only
http(s), mailto, tel and relative links). Inline editing is plain text only.

End-to-end tests type `<img onerror>` and `<script>` into a Raw HTML block and check that no
script runs.

## Testing

- **Unit (Vitest, 52 tests):** import/export round-trip of all samples, block encoding,
  malformed input, sanitizing, CSS editing, HTML→blocks, rich text, CSS inlining and email HTML,
  pre-send checks, store actions and undo grouping, version history, zoom fit.
- **End-to-end (Playwright, 14 tests):** one test per flow the brief asks to demo (load, create,
  drag/drop and reorder, edit a block, edit HTML/CSS, live preview, export JSON) plus rich text,
  version restore, email-ready HTML, malformed import, script blocking, and an **axe-core
  accessibility scan** of every step in light and dark themes.
- Writing the end-to-end tests caught two real bugs: inline-edited text appearing twice, and
  form labels that included their hint text. Both are fixed.

## Limitations and trade-offs

- **No backend.** Templates live in the browser (localStorage, ~5 MB). Uploaded images are
  stored as data URLs inside the template, which makes the JSON larger.
- **Sample images** point to `localhost:8089`, which readers can't reach. The canvas shows a
  placeholder and the Review checklist flags them.
- **Alt text** uses a `URL|alt` convention because the schema has no alt field.
- **Rich text** is limited to bold, italic, underline and links in paragraphs and columns,
  stored as a small allow-listed HTML subset; headlines and button labels stay plain text.
  Canvas formatting uses `document.execCommand` (deprecated, still supported everywhere).
- **Style controls** change the standard selectors the blocks use (`body`, `h1`, `p`,
  `a.button`). Other rules (e.g. `.footer`) are edited in Code mode.
- **HTML that matches no block type** becomes a Raw HTML block: it is kept, but edited as HTML.
- **Email-client rendering:** the email-ready export uses tables and inlined CSS, but it hasn't
  been tested in real inboxes (Litmus or Email on Acid would be the next step). Web fonts and
  complex Raw HTML (flexbox) still depend on the email app.
- **Version history** is kept in the browser (25 versions per template), not on a server.
- Very long emails stop at 40% when fitting the screen and scroll from there.

**Next, with more time:** inbox testing of the email HTML, a backend for templates, history and
images, multi-column layouts as one block, and collaborative editing.
