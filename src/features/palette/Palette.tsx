/** Left panel: block cards you can drag onto the canvas (or click to add). */
import { useDraggable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import type { KnownBlockType } from '../../core/types'
import { cn } from '../../lib/cn'
import { PanelTitle } from '../../components/ui'
import { addBlockNearSelection } from '../actions'
import { BLOCK_META, PALETTE } from '../blocks/blockMeta'
import { PALETTE_PREFIX } from '../dnd/EditorDnd'

export function Palette() {
  return (
    <section aria-label="Blocks" className="flex flex-col">
      <PanelTitle>Blocks</PanelTitle>
      <div className="grid grid-cols-2 gap-2">
        {PALETTE.map((type, i) => (
          <PaletteCard key={type} type={type} index={i} />
        ))}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Drag a block onto the email, or click one to add it below the selected block.
      </p>
    </section>
  )
}

function PaletteCard({ type, index }: { type: KnownBlockType; index: number }) {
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
      onClick={() => addBlockNearSelection(type)}
      aria-label={`Add ${meta.label} block`}
      style={{ animationDelay: `${index * 30}ms` }}
      className={cn(
        'rise-in group relative flex cursor-grab flex-col items-start gap-2 rounded-xl border border-line bg-surface p-3 text-left',
        'transition-all duration-200 ease-calm hover:-translate-y-0.5 hover:border-line-strong hover:shadow-sm active:cursor-grabbing',
        isDragging && 'opacity-40',
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent transition-transform duration-200 ease-calm group-hover:scale-105">
        <Icon className="size-4" strokeWidth={2} />
      </span>
      <span>
        <span className="block text-[13px] font-medium text-ink">{meta.label}</span>
        <span className="block text-[11px] leading-snug text-muted">{meta.hint}</span>
      </span>
      <Plus className="absolute top-2.5 right-2.5 size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  )
}
