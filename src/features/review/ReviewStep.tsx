/**
 * Step 3, Review: the email on a desktop screen and a phone side by side, plus a short
 * "before you send" list. Each finding is a button that takes you to the block to fix it.
 */
import { AlertTriangle, CheckCircle2, ChevronRight, Lightbulb } from 'lucide-react'
import { useMemo } from 'react'
import { isReadyToSend, runChecks, type Finding } from '../../core/checks'
import { cn } from '../../lib/cn'
import { Field, TextInput } from '../../components/ui'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { PreviewFrame } from '../preview/PreviewFrame'
import { NextStep } from '../shell/NextStep'

export function ReviewStep() {
  const template = useEditorStore(selectActiveTemplate)
  const variables = useEditorStore((s) => s.previewVariables)
  const setVariable = useEditorStore((s) => s.setPreviewVariable)
  const findings = useMemo(
    () => (template ? runChecks(template, variables) : []),
    [template, variables],
  )
  if (!template) return null
  const ready = isReadyToSend(findings)

  return (
    <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[1fr_340px] lg:grid-rows-1 xl:grid-cols-[1fr_380px]">
      <section aria-label="Previews" className="relative min-h-0 min-w-0 bg-desk">
        {/* Only this inner area scrolls, so the next-step bar below it stays in place. */}
        <div className="h-full overflow-auto">
          <div className="flex min-h-full flex-wrap items-start justify-center gap-10 px-4 pt-6 pb-32 md:px-10 md:pt-10">
            <figure className="hidden w-full max-w-[680px] min-w-[420px] flex-1 md:block">
              <figcaption className="mb-3 text-[13px] font-medium text-muted">
                On a computer
              </figcaption>
              <div className="overflow-hidden rounded-[18px] bg-white shadow-paper ring-1 ring-black/5">
                <div className="flex h-9 items-center gap-1.5 border-b border-black/5 bg-[#f4f5f9] px-4">
                  <span className="size-2.5 rounded-full bg-[#e3e4ec]" />
                  <span className="size-2.5 rounded-full bg-[#e3e4ec]" />
                  <span className="size-2.5 rounded-full bg-[#e3e4ec]" />
                  <span className="ml-3 truncate text-[12px] text-[#4a4d63]">
                    {template.meta.name}
                  </span>
                </div>
                <PreviewFrame
                  template={template}
                  variables={variables}
                  className="h-[720px] w-full"
                  title="Desktop preview"
                />
              </div>
            </figure>
            <figure className="w-[300px] shrink-0">
              <figcaption className="mb-3 text-[13px] font-medium text-muted">
                On a phone
              </figcaption>
              <div className="overflow-hidden rounded-[44px] bg-ink p-[10px] shadow-paper">
                <div className="overflow-hidden rounded-[34px] bg-white">
                  {/* Rendered at a real phone width (375px), then scaled to fit the frame. */}
                  <div className="h-[600px] w-[280px] overflow-hidden">
                    <PreviewFrame
                      template={template}
                      variables={variables}
                      className="h-[800px] w-[375px] origin-top-left scale-[0.7467]"
                      title="Phone preview"
                    />
                  </div>
                </div>
              </div>
            </figure>
          </div>
        </div>
        <NextStep
          detail={
            ready
              ? 'No problems found.'
              : 'You can export anyway, or fix the items on the right first.'
          }
        />
      </section>

      <aside
        aria-label="Before you send"
        className="flex max-h-[40vh] min-h-0 flex-col overflow-y-auto border-t border-line bg-surface px-6 py-6 lg:max-h-none lg:border-t-0 lg:border-l"
      >
        <h2 className="font-display text-[22px] font-semibold tracking-tight text-ink">
          Before you send
        </h2>
        <p
          className={cn(
            'mt-1 flex items-center gap-1.5 text-[14px]',
            ready ? 'text-good' : 'text-warning',
          )}
        >
          {ready ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}
          {ready
            ? 'Looks ready to go.'
            : `${findings.filter((f) => f.severity === 'warning').length} things readers would notice.`}
        </p>

        <ul className="mt-5 space-y-2">
          {findings.map((f) => (
            <FindingRow key={f.id} finding={f} />
          ))}
          {findings.length === 0 && (
            <li className="rounded-2xl bg-surface-2 px-4 py-5 text-[14px] text-muted">
              Nothing to fix. Every block has its content, links and images.
            </li>
          )}
        </ul>

        <div className="mt-8 rounded-2xl bg-stamp-soft p-4">
          <Field label="Preview as" hint="This name replaces {{firstName}} in every preview.">
            <TextInput
              value={variables.firstName ?? ''}
              onChange={(e) => setVariable('firstName', e.target.value)}
              placeholder="A reader’s first name"
            />
          </Field>
        </div>
      </aside>
    </div>
  )
}

function FindingRow({ finding }: { finding: Finding }) {
  const setStep = useEditorStore((s) => s.setStep)
  const selectBlock = useEditorStore((s) => s.selectBlock)
  const warning = finding.severity === 'warning'
  const go = () => {
    if (!finding.blockId) return
    setStep('design')
    selectBlock(finding.blockId)
  }
  const Icon = warning ? AlertTriangle : Lightbulb
  const body = (
    <>
      <Icon className={cn('mt-0.5 size-4 shrink-0', warning ? 'text-warning' : 'text-muted')} />
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-ink">{finding.title}</span>
        <span className="block text-[13px] leading-snug text-muted">{finding.detail}</span>
      </span>
      {finding.blockId && (
        <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
      )}
    </>
  )
  const cls = cn(
    'group flex w-full items-start gap-3 rounded-2xl px-4 py-3 text-left',
    warning ? 'bg-stamp-soft/70' : 'bg-surface-2',
  )
  return (
    <li>
      {finding.blockId ? (
        <button
          type="button"
          onClick={go}
          className={cn(cls, 'transition-colors hover:ring-1 hover:ring-accent/40')}
          aria-label={`${finding.title}. Go to the block to fix it.`}
        >
          {body}
        </button>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  )
}
