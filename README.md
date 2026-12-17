# Mailcraft — drag-and-drop email template editor

React 19 + TypeScript (strict) + Vite. Work in progress: core data layer and the main editor
screen (palette, drag-and-drop canvas, inspector, live preview, undo/redo, import/export) are
done; the HTML/CSS code editor and the new-template dialog come next. The full README (architecture, sync model, security, trade-offs)
will be completed before submission.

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
  features/    UI by feature: topbar, palette, canvas, dnd, inspector, preview
  components/  shared UI primitives (buttons, fields, segmented control)
  lib/         small helpers (CSS scoping, downloads, class names)
  data/        user_templates.json
```

See `DECISIONS.md` for why things are built this way.
