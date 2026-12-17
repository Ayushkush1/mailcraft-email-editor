/**
 * The right-hand panel of the Design screen, as one scrolling column:
 *
 *   1. The selected block's settings, or a hint to click a block when none is selected.
 *   2. Email style, always visible below.
 *
 * Earlier versions swapped between the two, which meant people had to find the close button
 * to get back to the style controls. Here nothing is hidden and nothing needs closing.
 */
import { MousePointerClick } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { selectSelectedBlock, useEditorStore } from '../../store/editorStore'
import { BlockSheet } from './BlockSheet'
import { EmailStylePanel } from './EmailStylePanel'

export function DesignInspector() {
  const selected = useEditorStore(selectSelectedBlock)
  const scroller = useRef<HTMLDivElement>(null)

  // Selecting a block brings its settings into view at the top of the panel.
  useEffect(() => {
    if (selected?.id) scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [selected?.id])

  return (
    <div ref={scroller} className="h-full overflow-y-auto">
      <section
        aria-label={selected ? 'Selected block' : 'No block selected'}
        className="border-b border-line px-5 py-4"
      >
        {selected ? (
          <BlockSheet key={selected.id} block={selected} embedded />
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line-strong px-4 py-3.5">
            <MousePointerClick className="size-5 shrink-0 text-accent" strokeWidth={1.8} />
            <p className="text-[13px] leading-snug text-ink-2">
              <span className="font-semibold text-ink">Click any part of the email</span> to edit
              its text, link or image here.
            </p>
          </div>
        )}
      </section>
      <section aria-label="Email style" className="px-5 py-4">
        <EmailStylePanel embedded />
      </section>
    </div>
  )
}
