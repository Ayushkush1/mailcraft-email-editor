/**
 * A quiet bar at the bottom of each step that says what to do next, so the user never has to
 * wonder where to go. One sentence, one button.
 */
import { ChevronRight, Download } from 'lucide-react'
import { STEPS, useEditorStore, type Step } from '../../store/editorStore'
import { STEP_INFO } from './steps'

const PROMPTS: Record<Step, string> = {
  design: 'Happy with how it reads and looks?',
  review: 'Read it through on both screens?',
}

export function NextStep({ detail }: { detail?: string }) {
  const step = useEditorStore((s) => s.step)
  const setStep = useEditorStore((s) => s.setStep)
  const setExportOpen = useEditorStore((s) => s.setExportOpen)
  // After the last step, the next move is exporting.
  const next = STEPS[STEPS.indexOf(step) + 1]
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-6">
      <div className="pointer-events-auto flex items-center gap-4 rounded-2xl border border-line bg-surface/90 py-1.5 pr-1.5 pl-4 shadow-float backdrop-blur-md">
        <div className="text-[13px] leading-tight">
          <p className="font-semibold text-ink">{PROMPTS[step]}</p>
          {detail && <p className="text-muted [@media(max-height:780px)]:hidden">{detail}</p>}
        </div>
        <button
          type="button"
          onClick={() => (next ? setStep(next) : setExportOpen(true))}
          className="inline-flex h-9 items-center gap-1 rounded-xl bg-accent pr-3 pl-4 text-[14px] font-semibold text-accent-ink transition hover:brightness-110"
        >
          {next ? (
            <>
              Continue to {STEP_INFO[next].title}
              <ChevronRight className="size-4" />
            </>
          ) : (
            <>
              <Download className="size-4" />
              Export
            </>
          )}
        </button>
      </div>
    </div>
  )
}
