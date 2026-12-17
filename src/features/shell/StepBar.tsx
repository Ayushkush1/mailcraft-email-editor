/**
 * The four-step journey: Write, Style, Review, Export. It's a real sequence, so steps are
 * numbered; you can jump to any step at any time (⌘1–4).
 */
import { Check } from 'lucide-react'
import { cn } from '../../lib/cn'
import { STEPS, useEditorStore } from '../../store/editorStore'
import { STEP_INFO } from './steps'

export function StepBar() {
  const step = useEditorStore((s) => s.step)
  const setStep = useEditorStore((s) => s.setStep)
  const current = STEPS.indexOf(step)

  return (
    <nav aria-label="Steps">
      <ol className="flex items-center gap-1">
        {STEPS.map((s, i) => {
          const active = s === step
          const done = i < current
          return (
            <li key={s} className="flex items-center">
              {i > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    'mx-1 h-px w-5 transition-colors duration-300',
                    i <= current ? 'bg-accent/60' : 'bg-line-strong',
                  )}
                />
              )}
              <button
                type="button"
                onClick={() => setStep(s)}
                aria-current={active ? 'step' : undefined}
                data-tip={`${STEP_INFO[s].blurb} (⌘${i + 1})`}
                className={cn(
                  'group flex h-9 items-center gap-2 rounded-full py-1 pr-3.5 pl-1 transition-all duration-200 ease-calm',
                  active ? 'bg-accent-soft' : 'hover:bg-surface-2',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full text-[12px] font-bold transition-all duration-200',
                    active
                      ? 'bg-accent text-accent-ink shadow-[0_4px_12px_-4px_var(--accent)]'
                      : done
                        ? 'bg-accent/15 text-accent'
                        : 'bg-surface-2 text-muted ring-1 ring-line group-hover:text-ink',
                  )}
                >
                  {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span
                  className={cn(
                    'text-[14px] font-semibold',
                    active
                      ? 'text-accent'
                      : done
                        ? 'text-ink-2'
                        : 'text-muted group-hover:text-ink',
                  )}
                >
                  {STEP_INFO[s].title}
                  <span className="sr-only">
                    , step {i + 1} of {STEPS.length}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
