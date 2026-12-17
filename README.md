# Mailcraft — drag-and-drop email template editor

React 19 + TypeScript (strict) + Vite. Work in progress: the core data layer is done; the
editor UI is being built next. The full README (architecture, sync model, security, trade-offs)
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
  store/       app state (next phase)
  features/    UI by feature (next phase)
  data/        user_templates.json
```

See `DECISIONS.md` for why things are built this way.
