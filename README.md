# Mailcraft — drag-and-drop email template editor

React 19 + TypeScript (strict) + Vite. A guided editor in three steps: **Design → Review → Export**.

- **Design:** one screen for content and look. Drag blocks from the dock or press "+" between
  blocks; double-click text to edit in place; select a block to edit its settings. With nothing
  selected, the **Email style** panel changes colours, font, sizes and button shape. A
  **Visual / Code** switch shows the email's HTML and CSS beside the same live email; edits in
  either direction update the other immediately. Undo/redo everywhere.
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
  features/    UI by feature: topbar, shell (steps), design, canvas, dnd, review, export, templates
  components/  shared UI primitives (buttons, fields, segmented control)
  lib/         small helpers (CSS scoping, downloads, class names)
  data/        user_templates.json
```

See `DECISIONS.md` for why things are built this way.
