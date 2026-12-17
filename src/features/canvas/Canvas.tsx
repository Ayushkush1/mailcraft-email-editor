/**
 * Centre panel: the email being edited, rendered on a "desk" surface.
 *
 * The template's CSS is scoped to `.mc-email` (see lib/scopeCss.ts) so it styles the email
 * but not the editor around it.
 */
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { MousePointerClick, Sparkles } from 'lucide-react'
import { Fragment, useMemo } from 'react'
import { cn } from '../../lib/cn'
import { scopeCss } from '../../lib/scopeCss'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { addBlockNearSelection } from '../actions'
import { CANVAS_END_ID, useDragInfo } from '../dnd/EditorDnd'
import { SortableBlock } from './SortableBlock'

const SCOPE = '.mc-email'

export function Canvas() {
  const template = useEditorStore(selectActiveTemplate)
  const selectedBlockId = useEditorStore((s) => s.selectedBlockId)
  const flashBlockId = useEditorStore((s) => s.flashBlockId)
  const selectBlock = useEditorStore((s) => s.selectBlock)
  const device = useEditorStore((s) => s.device)
  const variables = useEditorStore((s) => s.previewVariables)
  const drag = useDragInfo()

  const styles = template?.styles ?? ''
  const scoped = useMemo(() => scopeCss(styles, SCOPE), [styles])
  const ids = useMemo(() => template?.blocks.map((b) => b.id) ?? [], [template?.blocks])

  if (!template)
    return <div className="grid h-full place-items-center text-muted">No template selected</div>

  const insertAt = drag?.kind === 'palette' ? drag.insertIndex : null
  const blocks = template.blocks

  return (
    <div className="h-full overflow-y-auto bg-desk" onClick={() => selectBlock(null)}>
      <style>{scoped}</style>
      <div className="px-6 pt-14 pb-24 md:px-10">
        <div
          key={template.id}
          className={cn(
            'mc-email rise-in mx-auto overflow-visible rounded-xl shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_30px_-12px_rgb(0_0_0/0.12)] ring-1 ring-black/5 transition-[max-width] duration-300 ease-calm',
            device === 'mobile' ? 'max-w-[375px]' : 'max-w-[680px]',
          )}
        >
          <div className="mx-auto max-w-[600px] px-5 py-8">
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-3">
                {blocks.map((block, i) => (
                  <Fragment key={block.id}>
                    {insertAt === i && <DropLine />}
                    <SortableBlock
                      block={block}
                      index={i}
                      count={blocks.length}
                      selected={block.id === selectedBlockId}
                      flash={block.id === flashBlockId}
                      css={styles}
                      variables={variables}
                    />
                  </Fragment>
                ))}
                {insertAt === blocks.length && blocks.length > 0 && <DropLine />}
              </div>
            </SortableContext>
            {blocks.length === 0 ? <EmptyCanvas active={insertAt !== null} /> : <EndDropZone />}
          </div>
        </div>
      </div>
    </div>
  )
}

/** The sage line that shows where a palette block will land. */
function DropLine() {
  return (
    <div aria-hidden className="relative -my-1.5 h-0">
      <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_20%,transparent)]" />
      <div className="absolute top-1/2 -left-1 size-2 -translate-y-1/2 rounded-full bg-accent" />
      <div className="absolute top-1/2 -right-1 size-2 -translate-y-1/2 rounded-full bg-accent" />
    </div>
  )
}

/** Invisible target below the last block, so you can drop "at the end". */
function EndDropZone() {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_END_ID })
  return (
    <div
      ref={setNodeRef}
      className={cn('mt-3 h-16 rounded-lg transition-colors', isOver && 'bg-accent/5')}
    />
  )
}

function EmptyCanvas({ active }: { active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_END_ID })
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 text-center font-sans transition-all duration-200 ease-calm',
        isOver || active ? 'border-[#4f7a6a] bg-[#4f7a6a0d]' : 'border-[#d9d5cd]',
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-[#e6efea] text-[#4f7a6a]">
        <Sparkles className="size-5" />
      </span>
      <p className="text-[15px] font-medium text-[#1f1e1c]">Start with a block</p>
      <p className="max-w-64 text-[13px] leading-relaxed text-[#8a8780]">
        Drag one in from the left, or start with a headline.
      </p>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          addBlockNearSelection('header')
        }}
        className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#4f7a6a] px-3 text-[13px] font-medium text-white transition hover:brightness-110"
      >
        <MousePointerClick className="size-3.5" /> Add a header
      </button>
    </div>
  )
}
