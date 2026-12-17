# Mailcraft — drag-and-drop email template editor

React 19 + TypeScript (strict) + Vite. A guided editor: **Write → Style → Review → Export**.

- **Write:** drag blocks from the dock or press "+" between blocks; double-click text to edit in
  place; block settings slide in when you select a block; undo/redo everywhere.
- **Style:** edit the template CSS and the email HTML; both stay in sync with the blocks and the
  live preview (desktop or phone width).
- **Review:** desktop and phone previews side by side, plus a "before you send" checklist that
  links each problem to its block.
- **Export:** download one template or all, in the original JSON structure; copy email HTML.

Work in progress: README sections on architecture, sync and security are being finalised.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run typecheck  # tsc in strict mode
npm run build      # production build
```

Requires Node 20+.

## Sample data

`src/data/user_templates.json` (the supplied file) loads automatically. Any file with the same
shape can be imported from the app.

## Project layout

```
src/
  core/        pure TypeScript, no React: types, validation, parse, serialize, render, sanitize
  store/       Zustand store (single source of truth), autosave
  features/    UI by feature: topbar, shell (steps), write, canvas, dnd, style, review, export, templates
  components/  shared UI primitives (buttons, fields, segmented control)
  lib/         small helpers (CSS scoping, downloads, class names)
  data/        user_templates.json
```

See `DECISIONS.md` for why things are built this way.
