/**
 * Drag and drop for the whole editor (dnd-kit).
 *
 * Two kinds of drag share one DndContext:
 *  1. Palette card -> canvas: creates a new block at the drop position.
 *  2. Canvas block -> canvas: reorders (dnd-kit's sortable preset animates the others aside).
 *
 * Ids: palette cards are `palette:<type>`, canvas blocks use the block id, and the empty area
 * at the end of the canvas is `canvas-end`.
 *
 * For palette drags the list doesn't shift (the new block isn't in the list yet), so we compute
 * an insert index from the pointer position and the canvas draws a drop line there.
 */
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { GripVertical } from 'lucide-react'
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Block, KnownBlockType } from '../../core/types'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { BLOCK_META, blockSummary } from '../blocks/blockMeta'

export const PALETTE_PREFIX = 'palette:'
export const CANVAS_END_ID = 'canvas-end'

type DragInfo =
  | { kind: 'palette'; type: KnownBlockType; insertIndex: number | null }
  | { kind: 'block'; block: Block }
  | null

const DragContext = createContext<DragInfo>(null)
/** What is being dragged right now (canvas uses it to draw the drop line). */
export const useDragInfo = () => useContext(DragContext)

const paletteType = (id: string | number): KnownBlockType | null =>
  typeof id === 'string' && id.startsWith(PALETTE_PREFIX)
    ? (id.slice(PALETTE_PREFIX.length) as KnownBlockType)
    : null

export function EditorDnd({ children }: { children: ReactNode }) {
  const [drag, setDrag] = useState<DragInfo>(null)
  const sensors = useSensors(
    // 4px of movement before a drag starts, so a click still selects a block.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const blocks = () => selectActiveTemplate(useEditorStore.getState())?.blocks ?? []

  const onDragStart = ({ active }: DragStartEvent) => {
    const type = paletteType(active.id)
    if (type) return setDrag({ kind: 'palette', type, insertIndex: null })
    const block = blocks().find((b) => b.id === active.id)
    if (block) setDrag({ kind: 'block', block })
  }

  /** Palette drags: work out "before or after the block under the pointer". */
  const onDragMove = ({ active, over }: DragMoveEvent) => {
    if (drag?.kind !== 'palette') return
    let insertIndex: number | null = null
    if (over?.id === CANVAS_END_ID) insertIndex = blocks().length
    else if (over) {
      const index = blocks().findIndex((b) => b.id === over.id)
      const dragged = active.rect.current.translated
      if (index !== -1 && dragged) {
        const draggedCenter = dragged.top + dragged.height / 2
        const overCenter = over.rect.top + over.rect.height / 2
        insertIndex = draggedCenter > overCenter ? index + 1 : index
      }
    }
    if (insertIndex !== drag.insertIndex) setDrag({ ...drag, insertIndex })
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const store = useEditorStore.getState()
    if (drag?.kind === 'palette' && drag.insertIndex !== null) {
      store.addBlock(drag.type, drag.insertIndex)
    } else if (drag?.kind === 'block' && over && active.id !== over.id) {
      const list = blocks()
      const from = list.findIndex((b) => b.id === active.id)
      const to =
        over.id === CANVAS_END_ID ? list.length - 1 : list.findIndex((b) => b.id === over.id)
      if (from !== -1 && to !== -1) {
        store.moveBlock(from, to)
        useEditorStore.setState({
          flashBlockId: String(active.id),
          selectedBlockId: String(active.id),
        })
      }
    }
    setDrag(null)
  }

  const announcements = useMemo<Announcements>(
    () => ({
      onDragStart: ({ active }) => `Picked up ${labelFor(active.id)}.`,
      onDragOver: ({ active, over }) =>
        over
          ? `${labelFor(active.id)} is over position ${positionOf(over.id)}.`
          : `${labelFor(active.id)} is no longer over the email.`,
      onDragEnd: ({ active, over }) =>
        over ? `Dropped ${labelFor(active.id)} at position ${positionOf(over.id)}.` : `Cancelled.`,
      onDragCancel: ({ active }) => `Stopped dragging ${labelFor(active.id)}.`,
    }),
    [],
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDrag(null)}
      accessibility={{ announcements }}
    >
      <DragContext.Provider value={drag}>{children}</DragContext.Provider>
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
        {drag && <DragPreview drag={drag} />}
      </DragOverlay>
    </DndContext>
  )
}

function DragPreview({ drag }: { drag: NonNullable<DragInfo> }) {
  const type = drag.kind === 'palette' ? drag.type : drag.block.type
  const meta = BLOCK_META[type]
  const Icon = meta.icon
  const summary = drag.kind === 'block' ? blockSummary(drag.block) : meta.hint
  return (
    <div className="flex w-64 rotate-[1.5deg] cursor-grabbing items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 shadow-float">
      <GripVertical className="size-4 text-muted" />
      <span className="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-ink">{meta.label}</span>
        <span className="block truncate text-xs text-muted">{summary}</span>
      </span>
    </div>
  )
}

function labelFor(id: string | number): string {
  const type = paletteType(id)
  if (type) return `new ${BLOCK_META[type].label}`
  const block = selectActiveTemplate(useEditorStore.getState())?.blocks.find((b) => b.id === id)
  return block ? BLOCK_META[block.type].label : 'block'
}

function positionOf(id: string | number): string {
  const list = selectActiveTemplate(useEditorStore.getState())?.blocks ?? []
  if (id === CANVAS_END_ID) return `${list.length + 1} (end)`
  const i = list.findIndex((b) => b.id === id)
  return `${i + 1} of ${list.length}`
}
