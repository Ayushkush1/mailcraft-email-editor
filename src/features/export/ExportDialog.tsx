/**
 * Export, as a dialog opened from the top bar (or the Review step's next-step bar, or ⇧⌘E).
 * One clear primary action (download this template), two alternatives, and the exact JSON that
 * will be downloaded, so the user can see the structure is preserved.
 */
import { ClipboardCopy, FileCode2, FileJson, Files } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { serializeTemplate } from '../../core/serialize'
import { Dialog } from '../../components/ui'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { copyEmailHtml, downloadEmailHtml, exportJson } from '../actions'

export function ExportDialog() {
  const open = useEditorStore((s) => s.exportOpen)
  const setExportOpen = useEditorStore((s) => s.setExportOpen)
  const name = useEditorStore((s) => selectActiveTemplate(s)?.meta.name ?? 'template')
  return (
    <Dialog
      open={open}
      onClose={() => setExportOpen(false)}
      title={`Export ${name}`}
      width="max-w-[640px]"
    >
      {open && <ExportOptions onDone={() => setExportOpen(false)} />}
    </Dialog>
  )
}

function ExportOptions({ onDone }: { onDone: () => void }) {
  const template = useEditorStore(selectActiveTemplate)
  const count = useEditorStore((s) => s.templates.length)
  const dirty = useEditorStore((s) => (s.activeId ? s.dirtyIds.includes(s.activeId) : false))
  const [showJson, setShowJson] = useState(false)
  const json = useMemo(
    () => (template ? JSON.stringify(serializeTemplate(template, { touch: dirty }), null, 2) : ''),
    [template, dirty],
  )
  if (!template) return null
  const version = Number(template.meta.version.$numberLong)

  const run = (fn: () => void) => () => {
    fn()
    onDone()
  }

  return (
    <div className="-mt-3">
      <p className="max-w-[56ch] text-[14px] leading-relaxed text-muted">
        {dirty
          ? `Downloading saves your changes as version ${version + 1}.`
          : `Version ${version}, no unsaved changes.`}{' '}
        The file keeps the same structure as the original: blocks, styles and metadata.
      </p>

      <div className="mt-5 grid gap-3">
        <button
          type="button"
          autoFocus
          onClick={run(() => exportJson('active'))}
          className="flex items-center gap-4 rounded-2xl bg-accent p-5 text-left text-accent-ink shadow-[0_16px_32px_-18px_var(--accent)] transition hover:brightness-110"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <FileJson className="size-6" strokeWidth={1.6} />
          </span>
          <span className="flex-1">
            <span className="block font-display text-[18px] font-semibold">
              Download this template
            </span>
            <span className="block text-[13px] opacity-85">
              A JSON file you can import again or hand to the template service.
            </span>
          </span>
        </button>
        <OptionCard
          icon={<Files className="size-5" />}
          title="Download all templates"
          text={`All ${count}, in one user_templates.json`}
          onClick={run(() => exportJson('all'))}
        />
      </div>

      <div className="mt-5 rounded-2xl bg-surface-2 p-4">
        <p className="text-[14px] font-semibold text-ink">Email-ready HTML</p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
          Table layout with styles inlined on every element, which Gmail and Outlook need.
          Placeholders like {'{{firstName}}'} stay for your email platform to fill.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <OptionCard
            icon={<ClipboardCopy className="size-5" />}
            title="Copy HTML"
            text="Paste into your email platform"
            onClick={run(() => void copyEmailHtml())}
          />
          <OptionCard
            icon={<FileCode2 className="size-5" />}
            title="Download .html"
            text="Send a test or keep a copy"
            onClick={run(downloadEmailHtml)}
          />
        </div>
      </div>

      <div className="mt-5">
        <button
          type="button"
          onClick={() => setShowJson((v) => !v)}
          className="text-[14px] font-semibold text-accent hover:underline"
          aria-expanded={showJson}
        >
          {showJson ? 'Hide the JSON' : 'See exactly what will be downloaded'}
        </button>
        {showJson && (
          <pre className="rise-in mt-3 max-h-[300px] overflow-auto rounded-2xl border border-line bg-surface-2 p-4 font-mono text-[12px] leading-relaxed text-ink-2">
            {json}
          </pre>
        )}
      </div>
    </div>
  )
}

function OptionCard({
  icon,
  title,
  text,
  onClick,
}: {
  icon: ReactNode
  title: string
  text: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-left transition-all duration-200 ease-calm hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-float"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
        {icon}
      </span>
      <span>
        <span className="block text-[14px] font-semibold text-ink">{title}</span>
        <span className="block text-[12px] text-muted">{text}</span>
      </span>
    </button>
  )
}
