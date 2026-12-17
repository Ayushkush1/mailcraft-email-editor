/** App header: brand, template switcher, view mode, history, theme, import/export. */
import { Columns2, Download, Eye, Moon, PencilRuler, Redo2, Sun, Undo2, Upload } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { parseTemplatesJson } from '../../core/parse'
import { Button, IconButton, Segmented } from '../../components/ui'
import { useDismiss } from '../../lib/useDismiss'
import { redo, undo, useEditorStore, useHistory, type ViewMode } from '../../store/editorStore'
import { exportJson } from '../actions'
import { TemplateSwitcher } from './TemplateSwitcher'

export function TopBar() {
  const viewMode = useEditorStore((s) => s.viewMode)
  const setViewMode = useEditorStore((s) => s.setViewMode)
  const theme = useEditorStore((s) => s.theme)
  const setTheme = useEditorStore((s) => s.setTheme)
  const canUndo = useHistory((h) => h.pastStates.length > 0)
  const canRedo = useHistory((h) => h.futureStates.length > 0)

  return (
    <header className="relative z-30 flex h-14 items-center gap-3 border-b border-line bg-surface px-3">
      <div className="flex items-center gap-2 pr-1">
        <Logo />
        <span className="hidden text-[14px] font-semibold tracking-tight text-ink sm:block">
          Mailcraft
        </span>
      </div>
      <div className="h-5 w-px bg-line" />
      <TemplateSwitcher />
      <SaveState />

      <div className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
        <Segmented<ViewMode>
          label="View"
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: 'edit', label: 'Edit', icon: <PencilRuler className="size-3.5" /> },
            { value: 'split', label: 'Split', icon: <Columns2 className="size-3.5" /> },
            { value: 'preview', label: 'Preview', icon: <Eye className="size-3.5" /> },
          ]}
        />
      </div>

      <div className="ml-auto flex items-center gap-1">
        <IconButton label="Undo (⌘Z)" disabled={!canUndo} onClick={undo}>
          <Undo2 className="size-4" />
        </IconButton>
        <IconButton label="Redo (⇧⌘Z)" disabled={!canRedo} onClick={redo}>
          <Redo2 className="size-4" />
        </IconButton>
        <IconButton
          label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </IconButton>
        <div className="mx-1 h-5 w-px bg-line" />
        <ImportButton />
        <ExportMenu />
      </div>
    </header>
  )
}

function Logo() {
  return (
    <span className="flex size-7 items-center justify-center rounded-lg bg-accent text-accent-ink shadow-sm">
      <svg
        viewBox="0 0 24 24"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="m4 7 8 6 8-6" />
      </svg>
    </span>
  )
}

/** "Saved just now" / "Unsaved changes" indicator. Autosave runs continuously; ⌘S commits a version. */
function SaveState() {
  const lastSavedAt = useEditorStore((s) => s.lastSavedAt)
  const activeDirty = useEditorStore((s) => (s.activeId ? s.dirtyIds.includes(s.activeId) : false))
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 15_000)
    return () => clearInterval(t)
  }, [])
  const ago = lastSavedAt ? relative(lastSavedAt) : null
  return (
    <span className="hidden items-center gap-1.5 text-xs text-muted md:flex" aria-live="polite">
      <span
        className={
          activeDirty ? 'size-1.5 rounded-full bg-warning' : 'size-1.5 rounded-full bg-accent'
        }
      />
      {activeDirty ? 'Edited' : 'Saved'}
      {ago && <span className="text-muted/80">· autosaved {ago}</span>}
    </span>
  )
}

function relative(at: number): string {
  const s = Math.round((Date.now() - at) / 1000)
  if (s < 10) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  return m < 60 ? `${m}m ago` : new Date(at).toLocaleTimeString(undefined, { timeStyle: 'short' })
}

function ImportButton() {
  const input = useRef<HTMLInputElement>(null)
  const importTemplates = useEditorStore((s) => s.importTemplates)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    const { templates, issues } = parseTemplatesJson(await file.text())
    const errors = issues.filter((i) => i.severity === 'error')
    const warnings = issues.length - errors.length
    if (templates.length === 0) {
      toast.error('Nothing imported', {
        description: errors[0]?.message ?? 'The file has no templates.',
      })
      return
    }
    importTemplates(templates, issues)
    const extra = [
      errors.length && `${errors.length} skipped`,
      warnings && `${warnings} fixed automatically`,
    ]
      .filter(Boolean)
      .join(', ')
    toast.success(
      `Imported ${templates.length} ${templates.length === 1 ? 'template' : 'templates'}`,
      extra ? { description: extra } : undefined,
    )
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          void onFile(e.target.files?.[0])
          e.target.value = '' // allow importing the same file again
        }}
      />
      <Button variant="ghost" size="md" onClick={() => input.current?.click()}>
        <Upload className="size-3.5" /> <span className="hidden md:inline">Import</span>
      </Button>
    </>
  )
}

function ExportMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)
  const run = (scope: 'active' | 'all') => {
    exportJson(scope)
    setOpen(false)
  }
  return (
    <div ref={ref} className="relative">
      <Button
        variant="primary"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Download className="size-3.5" /> Export
      </Button>
      {open && (
        <div
          role="menu"
          className="rise-in absolute top-11 right-0 z-50 w-64 rounded-xl border border-line bg-surface p-1.5 shadow-float"
        >
          <MenuItem
            title="This template"
            description="One template as JSON"
            onClick={() => run('active')}
          />
          <MenuItem
            title="All templates"
            description="Same format as user_templates.json"
            onClick={() => run('all')}
          />
        </div>
      )}
    </div>
  )
}

function MenuItem({
  title,
  description,
  onClick,
}: {
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      role="menuitem"
      type="button"
      onClick={onClick}
      className="w-full rounded-lg px-3 py-2 text-left transition-colors hover:bg-accent-soft"
    >
      <span className="block text-[13px] font-medium text-ink">{title}</span>
      <span className="block text-xs text-muted">{description}</span>
    </button>
  )
}
