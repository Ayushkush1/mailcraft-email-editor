/** Template menu: search and switch templates, create a new one, import, edit details. */
import {
  Check,
  ChevronDown,
  FilePlus2,
  History,
  Search,
  SlidersHorizontal,
  Upload,
} from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useDismiss } from '../../lib/useDismiss'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { pickImportFile } from '../actions'
import { NewTemplateDialog } from '../templates/NewTemplateDialog'
import { TemplateDetailsDialog } from '../templates/TemplateDetailsDialog'
import { VersionHistoryDialog } from '../templates/VersionHistoryDialog'

export function TemplateSwitcher() {
  const [open, setOpen] = useState(false)
  const [dialog, setDialog] = useState<'new' | 'details' | 'history' | null>(null)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  const templates = useEditorStore((s) => s.templates)
  const active = useEditorStore(selectActiveTemplate)
  const dirtyIds = useEditorStore((s) => s.dirtyIds)
  const selectTemplate = useEditorStore((s) => s.selectTemplate)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return templates
    // Name matches rank above matches in description, tags or status.
    const score = (t: (typeof templates)[number]) => {
      if (t.meta.name.toLowerCase().includes(q)) return 2
      const rest = [
        t.meta.description,
        t.meta.status,
        t.meta.metadata.category,
        ...t.meta.metadata.tags,
      ]
      return rest.join(' ').toLowerCase().includes(q) ? 1 : 0
    }
    return templates
      .map((t) => ({ t, s: score(t) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.t)
  }, [templates, query])

  const pick = (id: string) => {
    selectTemplate(id)
    setOpen(false)
    setQuery('')
  }

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-10 max-w-[200px] min-w-0 md:max-w-[320px] items-center gap-2 rounded-xl px-3 transition-colors hover:bg-surface-2"
      >
        <span className="min-w-0 truncate text-[15px] font-semibold text-ink">
          {active?.meta.name ?? 'Choose a template'}
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-muted transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div className="rise-in absolute top-12 left-0 z-50 w-[min(420px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-surface shadow-float">
          <div className="flex items-center gap-2.5 border-b border-line px-4">
            <Search className="size-4 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a template"
              aria-label="Find a template"
              className="h-12 flex-1 bg-transparent text-[14px] text-ink placeholder:text-muted focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filtered[0]) pick(filtered[0].id)
              }}
            />
          </div>
          <ul role="listbox" aria-label="Templates" className="max-h-[380px] overflow-y-auto p-2">
            {filtered.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={t.id === active?.id}
                  onClick={() => pick(t.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                    t.id === active?.id ? 'bg-accent-soft' : 'hover:bg-surface-2',
                  )}
                >
                  <TemplateSwatch css={t.styles} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[14px] font-semibold text-ink">
                        {t.meta.name}
                      </span>
                      {dirtyIds.includes(t.id) && (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-stamp"
                          title="Edited since last saved version"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-muted">
                      {statusWord(t.meta.status)}, {t.blocks.length} blocks, version{' '}
                      {t.meta.version.$numberLong}
                    </p>
                  </div>
                  {t.id === active?.id && <Check className="size-4 shrink-0 text-accent" />}
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-3 py-10 text-center text-[13px] text-muted">
                Nothing called “{query}” yet.
              </li>
            )}
          </ul>
          <div className="grid grid-cols-4 gap-1 border-t border-line p-2">
            <MenuAction
              icon={<FilePlus2 className="size-4" />}
              label="New"
              onClick={() => (setOpen(false), setDialog('new'))}
            />
            <MenuAction
              icon={<SlidersHorizontal className="size-4" />}
              label="Details"
              onClick={() => (setOpen(false), setDialog('details'))}
            />
            <MenuAction
              icon={<History className="size-4" />}
              label="History"
              onClick={() => (setOpen(false), setDialog('history'))}
            />
            <MenuAction
              icon={<Upload className="size-4" />}
              label="Import"
              onClick={() => (setOpen(false), pickImportFile())}
            />
          </div>
        </div>
      )}

      <NewTemplateDialog open={dialog === 'new'} onClose={() => setDialog(null)} />
      <TemplateDetailsDialog open={dialog === 'details'} onClose={() => setDialog(null)} />
      <VersionHistoryDialog open={dialog === 'history'} onClose={() => setDialog(null)} />
    </div>
  )
}

function MenuAction({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-ink-2 transition-colors hover:bg-accent-soft hover:text-accent"
    >
      {icon}
      {label}
    </button>
  )
}

function statusWord(status: string): string {
  return status.charAt(0) + status.slice(1).toLowerCase()
}

/** A tiny colour swatch taken from the template's own CSS (body background + h1 colour). */
function TemplateSwatch({ css }: { css: string }) {
  const bg =
    css.match(/body\s*\{[^}]*background(?:-color)?\s*:\s*([^;}]+)/i)?.[1]?.trim() ?? '#ffffff'
  const fg = css.match(/h1\s*\{[^}]*color\s*:\s*([^;}]+)/i)?.[1]?.trim() ?? '#1d1f33'
  return (
    <span
      className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1 ring-line"
      style={{ background: bg }}
      aria-hidden
    >
      <span className="h-1.5 w-5 rounded-full" style={{ background: fg }} />
    </span>
  )
}
