/**
 * Slim block dock on the left of the Write step. Each tile can be dragged onto the email,
 * or clicked to add below the selected block.
 */
import { useDraggable } from '@dnd-kit/core'
import type { KnownBlockType } from '../../core/types'
import { cn } from '../../lib/cn'
import { insertBlock } from '../actions'
import { BLOCK_META, PALETTE } from '../blocks/blockMeta'
import { PALETTE_PREFIX } from '../dnd/EditorDnd'

export function Dock() {
  return (
    <nav
      aria-label="Add blocks"
      className="flex h-full flex-col items-center gap-1 overflow-y-auto border-r border-line bg-surface py-4"
    >
      <p className="mb-2 text-[12px] font-semibold text-muted">Add</p>
      {PALETTE.map((type) => (
        <DockTile key={type} type={type} />
      ))}
    </nav>
  )
}

function DockTile({ type }: { type: KnownBlockType }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `${PALETTE_PREFIX}${type}`,
  })
  const meta = BLOCK_META[type]
  const Icon = meta.icon
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      onClick={() => insertBlock(type)}
      aria-label={`Add ${meta.label}: ${meta.hint}. Drag onto the email or press to add below the selection.`}
      className={cn(
        'group flex w-[76px] cursor-grab flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 transition-all duration-200 ease-calm',
        'hover:bg-accent-soft active:cursor-grabbing',
        isDragging && 'opacity-30',
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-xl bg-surface-2 text-ink-2 ring-1 ring-line transition-all duration-200 ease-calm group-hover:-translate-y-0.5 group-hover:bg-surface group-hover:text-accent group-hover:shadow-[0_8px_18px_-10px_var(--accent)] group-hover:ring-accent/30">
        <Icon className="size-5" strokeWidth={1.8} />
      </span>
      <span className="text-[12px] leading-tight font-medium text-ink-2 group-hover:text-accent">
        {meta.label}
      </span>
    </button>
  )
}
