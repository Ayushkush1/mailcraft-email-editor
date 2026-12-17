/**
 * Version history: every saved version of the active template, newest first, with a live
 * preview. Restoring brings that version's content back as a normal (undoable) edit; saving
 * afterwards records it as a new version, so nothing is ever overwritten.
 */
import { History, RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { parseTemplates } from '../../core/parse'
import { renderEmailDocument } from '../../core/render'
import { cn } from '../../lib/cn'
import { Button, Dialog } from '../../components/ui'
import { selectActiveTemplate, undo, useEditorStore } from '../../store/editorStore'
import { useVersions, type VersionEntry } from '../../store/versions'

export function VersionHistoryDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const name = useEditorStore((s) => selectActiveTemplate(s)?.meta.name ?? '')
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`History of ${name}`}
      description="Every saved version is kept. Preview one, then restore it if you need it back."
      width="max-w-[880px]"
    >
      {open && <HistoryBody onClose={onClose} />}
    </Dialog>
  )
}

function HistoryBody({ onClose }: { onClose: () => void }) {
  const template = useEditorStore(selectActiveTemplate)
  const dirty = useEditorStore((s) => (s.activeId ? s.dirtyIds.includes(s.activeId) : false))
  const restore = useEditorStore((s) => s.restoreVersion)
  const entries = useVersions((s) => (template ? (s.byTemplate[template.id] ?? []) : []))
  const newestFirst = useMemo(() => [...entries].reverse(), [entries])
  const [picked, setPicked] = useState(0)
  const entry = newestFirst[picked]

  const previewHtml = useMemo(() => {
    if (!entry) return ''
    const t = parseTemplates([entry.snapshot]).templates[0]
    return t
      ? renderEmailDocument(t.blocks, t.styles, { markers: false, variables: { firstName: 'Sam' } })
      : ''
  }, [entry])

  if (!template) return null
  if (newestFirst.length === 0)
    return <p className="text-[14px] text-muted">No versions yet. Press ⌘S to save one.</p>

  const isCurrent = picked === 0 && !dirty

  const doRestore = () => {
    const old = parseTemplates([entry!.snapshot]).templates[0]
    if (!old) return
    restore(template.id, old)
    onClose()
    toast.success(`Restored version ${entry!.version}`, {
      description: 'Save (⌘S) to keep it as a new version.',
      action: { label: 'Undo', onClick: () => undo() },
    })
  }

  return (
    <div className="-mt-2 grid grid-cols-[260px_1fr] gap-5">
      <ol className="max-h-[420px] space-y-1 overflow-y-auto pr-1" aria-label="Versions">
        {dirty && (
          <li className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] text-warning">
            <span className="size-1.5 rounded-full bg-stamp" /> Current edits, not saved yet
          </li>
        )}
        {newestFirst.map((v, i) => (
          <li key={`${v.version}-${v.savedAt}`}>
            <button
              type="button"
              onClick={() => setPicked(i)}
              aria-current={i === picked}
              className={cn(
                'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                i === picked ? 'bg-accent-soft' : 'hover:bg-surface-2',
              )}
            >
              <History
                className={cn(
                  'mt-0.5 size-4 shrink-0',
                  i === picked ? 'text-accent' : 'text-muted',
                )}
              />
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-ink">
                  Version {v.version}
                  {i === 0 && !dirty && (
                    <span className="ml-2 rounded-md bg-good/15 px-1.5 py-px text-[11px] font-semibold text-good">
                      Current
                    </span>
                  )}
                </span>
                <span className="block text-[12px] text-muted">{describe(v)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="h-[360px] overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <iframe
            title={`Preview of version ${entry?.version}`}
            sandbox=""
            srcDoc={previewHtml}
            className="h-[600px] w-[166%] origin-top-left scale-[0.6] border-0"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-muted">
            {entry ? `${entry.snapshot.blocks.length} blocks, “${entry.snapshot.name}”` : ''}
          </p>
          <Button variant="primary" onClick={doRestore} disabled={isCurrent}>
            <RotateCcw className="size-4" />
            {isCurrent ? 'This is the current version' : `Restore version ${entry?.version}`}
          </Button>
        </div>
      </div>
    </div>
  )
}

function describe(v: VersionEntry): string {
  const d = new Date(v.savedAt)
  const when = Number.isNaN(d.getTime())
    ? v.savedAt
    : d.toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
  return v.kind === 'original' ? `Original, from ${when}` : `Saved ${when}`
}
