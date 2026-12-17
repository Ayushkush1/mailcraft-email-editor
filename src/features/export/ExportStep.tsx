/**
 * Step 4, Export: one clear primary action (download this template), two alternatives, and the
 * exact JSON that will be downloaded, so the user can see the structure is preserved.
 */
import { ClipboardCopy, FileJson, Files, FilePlus2, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { serializeTemplate } from '../../core/serialize'
import { cn } from '../../lib/cn'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { copyEmailHtml, exportJson, pickImportFile } from '../actions'
import { NewTemplateDialog } from '../templates/NewTemplateDialog'

export function ExportStep() {
  const template = useEditorStore(selectActiveTemplate)
  const count = useEditorStore((s) => s.templates.length)
  const dirty = useEditorStore((s) => (s.activeId ? s.dirtyIds.includes(s.activeId) : false))
  const [showJson, setShowJson] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const json = useMemo(
    () => (template ? JSON.stringify(serializeTemplate(template, { touch: dirty }), null, 2) : ''),
    [template, dirty],
  )
  if (!template) return null
  const version = Number(template.meta.version.$numberLong)

  return (
    <div className="h-full overflow-y-auto bg-desk">
      <div className="mx-auto max-w-[760px] px-8 pt-14 pb-20">
        <h1 className="font-display text-[34px] leading-tight font-semibold tracking-tight text-ink">
          {template.meta.name} is ready
        </h1>
        <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-muted">
          {dirty
            ? `Downloading saves your changes as version ${version + 1}. The file keeps the same structure as the original, with blocks, styles and metadata.`
            : `Version ${version} has no unsaved changes. The file keeps the same structure as the original, with blocks, styles and metadata.`}
        </p>

        <div className="mt-8 grid gap-3">
          <button
            type="button"
            onClick={() => exportJson('active')}
            className="group flex items-center gap-5 rounded-3xl bg-accent p-6 text-left text-accent-ink shadow-[0_20px_40px_-20px_var(--accent)] transition hover:brightness-110"
          >
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <FileJson className="size-7" strokeWidth={1.6} />
            </span>
            <span className="flex-1">
              <span className="block font-display text-[20px] font-semibold">
                Download this template
              </span>
              <span className="block text-[14px] opacity-80">
                A JSON file you can import again or hand to the template service.
              </span>
            </span>
          </button>
          <div className="grid grid-cols-2 gap-3">
            <OptionCard
              icon={<Files className="size-5" />}
              title="Download all templates"
              text={`All ${count}, in one user_templates.json`}
              onClick={() => exportJson('all')}
            />
            <OptionCard
              icon={<ClipboardCopy className="size-5" />}
              title="Copy email HTML"
              text="Paste straight into your email platform"
              onClick={() => void copyEmailHtml()}
            />
          </div>
        </div>

        <section className="mt-10">
          <button
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className="text-[14px] font-semibold text-accent hover:underline"
            aria-expanded={showJson}
          >
            {showJson ? 'Hide the JSON' : 'See exactly what will be downloaded'}
          </button>
          {showJson && (
            <pre className="rise-in mt-3 max-h-[420px] overflow-auto rounded-2xl border border-line bg-surface p-5 font-mono text-[12px] leading-relaxed text-ink-2">
              {json}
            </pre>
          )}
        </section>

        <div className="mt-12 flex flex-wrap gap-2 border-t border-line pt-6">
          <QuietAction
            icon={<FilePlus2 className="size-4" />}
            label="Start a new template"
            onClick={() => setNewOpen(true)}
          />
          <QuietAction
            icon={<Upload className="size-4" />}
            label="Import a JSON file"
            onClick={pickImportFile}
          />
        </div>
      </div>
      <NewTemplateDialog open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  )
}

function OptionCard({
  icon,
  title,
  text,
  onClick,
}: {
  icon: React.ReactNode
  title: string
  text: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-start gap-4 rounded-3xl border border-line bg-surface p-5 text-left transition-all duration-200 ease-calm hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-float"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
        {icon}
      </span>
      <span>
        <span className="block text-[15px] font-semibold text-ink">{title}</span>
        <span className="block text-[13px] text-muted">{text}</span>
      </span>
    </button>
  )
}

function QuietAction({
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
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[14px] font-semibold text-ink-2 transition-colors hover:bg-surface hover:text-accent',
      )}
    >
      {icon}
      {label}
    </button>
  )
}
