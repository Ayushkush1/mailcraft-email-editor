/**
 * The email being written, as a sheet of paper on the desk.
 *
 * The template's CSS is scoped to `.mc-email` (lib/scopeCss.ts), so it styles the email and
 * nothing else. Between blocks sit InsertGaps: drop targets during a drag, "+" buttons otherwise.
 */
import { useDroppable } from '@dnd-kit/core'
import { rectSortingStrategy, SortableContext } from '@dnd-kit/sortable'
import { Heading1, MousePointerClick, Pilcrow } from 'lucide-react'
import { Fragment, useLayoutEffect, useMemo, useRef } from 'react'
import { cn } from '../../lib/cn'
import { scopeCss } from '../../lib/scopeCss'
import { useIsCompact } from '../../lib/useMediaQuery'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { insertBlock } from '../actions'
import { CANVAS_END_ID, useDragInfo } from '../dnd/EditorDnd'
import { InsertGap } from './InsertGap'
import { SelectionRail } from './SelectionRail'
import { computeFit, ZoomContext } from './zoom'
import { SortableBlock } from './SortableBlock'

const SCOPE = '.mc-email'

export function Canvas() {
  const template = useEditorStore(selectActiveTemplate)
  const selectedBlockId = useEditorStore((s) => s.selectedBlockId)
  const flashBlockId = useEditorStore((s) => s.flashBlockId)
  const selectBlock = useEditorStore((s) => s.selectBlock)
  const variables = useEditorStore((s) => s.previewVariables)
  const drag = useDragInfo()
  const sheetRef = useRef<HTMLElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const layerRef = useRef<HTMLDivElement>(null)
  const compact = useIsCompact()
  const canvasZoom = useEditorStore((s) => s.canvasZoom)
  const canvasFit = useEditorStore((s) => s.canvasFit)
  const setCanvasFit = useEditorStore((s) => s.setCanvasFit)
  const zoom = compact ? 1 : canvasZoom === 'fit' ? canvasFit : canvasZoom

  // Measure what "fit" means for this screen and this email; re-measure when either changes.
  // offsetWidth/offsetHeight are the sheet's own (unzoomed) size, so zoom doesn't feed back.
  useLayoutEffect(() => {
    const view = viewRef.current
    const sheet = sheetRef.current
    if (!view || !sheet) return
    const measure = () =>
      setCanvasFit(
        computeFit(
          { width: view.clientWidth, height: view.clientHeight },
          { width: sheet.offsetWidth, height: sheet.offsetHeight },
        ),
      )
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(view)
    ro.observe(sheet)
    return () => ro.disconnect()
  }, [setCanvasFit, template?.id])

  const styles = template?.styles ?? ''
  const scoped = useMemo(() => scopeCss(styles, SCOPE), [styles])
  const ids = useMemo(() => template?.blocks.map((b) => b.id) ?? [], [template?.blocks])

  if (!template)
    return (
      <div className="grid h-full place-items-center text-muted">Choose a template to start</div>
    )

  const insertAt = drag?.kind === 'palette' ? drag.insertIndex : null
  const blocks = template.blocks
  const idle = drag === null

  return (
    <div ref={viewRef} className="h-full overflow-auto" onClick={() => selectBlock(null)}>
      <style>{scoped}</style>
      <div ref={layerRef} className="relative px-3 pt-4 pb-32 md:px-24 md:pt-[60px] md:pb-24">
        {/* The rail sits outside the zoomed sheet, so its buttons keep their full size. */}
        {idle && !compact && (
          <SelectionRail
            layer={layerRef}
            sheet={sheetRef}
            blocks={blocks}
            selectedId={selectedBlockId}
          />
        )}
        {/*
          CSS zoom (not transform: scale) so the layout and scrollbars follow the zoomed size.
        */}
        <ZoomContext.Provider value={zoom}>
          <div style={{ zoom }} className="transition-[zoom] duration-200 ease-calm">
            {/*
          Two layers on purpose: the outer <article> is our layout (centred sheet, shadow);
          the inner .mc-email receives the template's `body { … }` rules. If they were one
          element, a template's `body { margin: 0 }` would undo the centring.
        */}
            <article
              ref={sheetRef}
              key={template.id}
              aria-label={`Email: ${template.meta.name}`}
              className="paper-in relative mx-auto max-w-[680px] rounded-[20px] shadow-paper ring-1 ring-black/[0.04]"
            >
              <div className="mc-email min-h-[360px] rounded-[20px]">
                <div className="mx-auto max-w-[600px] px-4 py-8 md:px-6 md:py-10">
                  {/* rectSortingStrategy handles the mixed layout: full-width blocks and half-width columns. */}
                  <SortableContext items={ids} strategy={rectSortingStrategy}>
                    <div className="flex flex-wrap">
                      {blocks.map((block, i) => {
                        const half = block.type === 'column'
                        const betweenColumns = half && blocks[i - 1]?.type === 'column'
                        return (
                          <Fragment key={block.id}>
                            {!betweenColumns && (
                              <InsertGap index={i} dropping={insertAt === i} idle={idle} />
                            )}
                            <SortableBlock
                              block={block}
                              index={i}
                              count={blocks.length}
                              half={half}
                              selected={block.id === selectedBlockId}
                              flash={block.id === flashBlockId}
                              css={styles}
                              variables={variables}
                            />
                          </Fragment>
                        )
                      })}
                      {blocks.length > 0 && (
                        <InsertGap
                          index={blocks.length}
                          dropping={insertAt === blocks.length}
                          idle={idle}
                        />
                      )}
                    </div>
                  </SortableContext>
                  {blocks.length === 0 ? (
                    <EmptyPaper active={insertAt !== null} />
                  ) : (
                    <EndDropZone />
                  )}
                </div>
              </div>
            </article>
          </div>
        </ZoomContext.Provider>
      </div>
    </div>
  )
}

/** Invisible target under the last block, so "drop at the end" is easy to hit. */
function EndDropZone() {
  const { setNodeRef } = useDroppable({ id: CANVAS_END_ID })
  return <div ref={setNodeRef} className="h-14" />
}

/** A blank page is an invitation: one obvious first move, two quick starts. */
function EmptyPaper({ active }: { active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_END_ID })
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-[340px] flex-col items-center justify-center rounded-2xl border-2 border-dashed px-8 text-center font-sans transition-all duration-200 ease-calm',
        isOver || active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[#d5d8e6]',
      )}
    >
      <MousePointerClick className="size-7 text-[#5146e5]" strokeWidth={1.6} />
      <p className="mt-4 font-display text-[22px] font-semibold tracking-tight text-[#1d1f33]">
        A blank page
      </p>
      <p className="mt-1.5 max-w-72 text-[14px] leading-relaxed text-[#6e7290]">
        Drag a block here from the left, or begin with one of these.
      </p>
      <div className="mt-5 flex gap-2">
        <StartButton
          onClick={() => insertBlock('header')}
          icon={<Heading1 className="size-4" />}
          label="Add a headline"
        />
        <StartButton
          onClick={() => insertBlock('paragraph')}
          icon={<Pilcrow className="size-4" />}
          label="Add text"
        />
      </div>
    </div>
  )
}

function StartButton({
  onClick,
  icon,
  label,
}: {
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#5146e5] px-4 text-[14px] font-semibold text-white shadow-[0_8px_20px_-10px_#5146e5] transition hover:brightness-110"
    >
      {icon}
      {label}
    </button>
  )
}
