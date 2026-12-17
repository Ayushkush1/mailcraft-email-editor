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
