/** Top-bar dropdown: search and switch templates, or create a new one. */
import { Check, ChevronDown, FileText, Plus, Search } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useDismiss } from '../../lib/useDismiss'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'

export function TemplateSwitcher() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  const templates = useEditorStore((s) => s.templates)
  const active = useEditorStore(selectActiveTemplate)
  const dirtyIds = useEditorStore((s) => s.dirtyIds)
  const selectTemplate = useEditorStore((s) => s.selectTemplate)
  const createTemplate = useEditorStore((s) => s.createTemplate)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return templates
    // Name matches rank above matches in description/tags/status.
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

  const createNew = () => {
    // Phase 3 replaces this with the full "New template" dialog (name, starter picker).
    createTemplate({
      name: 'Untitled template',
      description: '',
      category: 'Marketing',
      tags: [],
      starter: 'blank',
    })
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-9 max-w-80 items-center gap-2 rounded-lg px-2.5 transition-colors hover:bg-accent-soft"
      >
        <FileText className="size-4 shrink-0 text-muted" />
        <span className="truncate text-[13px] font-medium text-ink">
          {active?.meta.name ?? 'Choose a template'}
        </span>
        {active && <StatusChip status={active.meta.status} />}
        <ChevronDown
          className={cn(
            'size-3.5 shrink-0 text-muted transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div className="rise-in absolute top-11 left-0 z-50 w-[380px] overflow-hidden rounded-xl border border-line bg-surface shadow-float">
          <div className="flex items-center gap-2 border-b border-line px-3">
            <Search className="size-4 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, tag or status"
              className="h-11 flex-1 bg-transparent text-[13px] text-ink placeholder:text-muted focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filtered[0]) pick(filtered[0].id)
              }}
            />
            <span className="text-[11px] text-muted">{filtered.length}</span>
          </div>
          <ul role="listbox" aria-label="Templates" className="max-h-[360px] overflow-y-auto p-1.5">
            {filtered.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={t.id === active?.id}
                  onClick={() => pick(t.id)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                    t.id === active?.id ? 'bg-accent-soft' : 'hover:bg-surface-2',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-ink">
                        {t.meta.name}
                      </span>
                      {dirtyIds.includes(t.id) && (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-warning"
                          title="Unsaved changes"
                        />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                      <StatusChip status={t.meta.status} />
                      <span>{t.blocks.length} blocks</span>
                      <span aria-hidden>·</span>
                      <span>v{t.meta.version.$numberLong}</span>
                      <span aria-hidden>·</span>
                      <span>
                        {new Date(t.meta.updatedAt.$date).toLocaleDateString(undefined, {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                  </div>
                  {t.id === active?.id && <Check className="mt-1 size-4 text-accent" />}
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-3 py-8 text-center text-xs text-muted">
                No templates match “{query}”.
              </li>
            )}
          </ul>
          <div className="border-t border-line p-1.5">
            <button
              type="button"
              onClick={createNew}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-accent transition-colors hover:bg-accent-soft"
            >
              <Plus className="size-4" /> New template
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function StatusChip({ status }: { status: string }) {
  const tone =
    status === 'PUBLISHED'
      ? 'bg-accent-soft text-accent'
      : status === 'ARCHIVED'
        ? 'bg-line text-muted'
        : 'bg-[color-mix(in_srgb,var(--warning)_14%,transparent)] text-warning'
  return (
    <span
      className={cn('rounded px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase', tone)}
    >
      {status.toLowerCase()}
    </span>
  )
}
