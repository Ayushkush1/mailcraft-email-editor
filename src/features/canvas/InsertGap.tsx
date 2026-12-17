/**
 * The space between two blocks. It does two jobs:
 *  - while a block is dragged from the dock, it shows the drop line if this is where it lands
 *  - on hover, it shows a "+" that opens a small block picker, so adding never requires dragging
 */
import { Plus } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import type { KnownBlockType } from '../../core/types'
import { cn } from '../../lib/cn'
import { useDismiss } from '../../lib/useDismiss'
import { insertBlock } from '../actions'
import { BLOCK_META, PALETTE } from '../blocks/blockMeta'

export function InsertGap({
  index,
  dropping,
  idle,
}: {
  index: number
  dropping: boolean
  idle: boolean
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  const add = (type: KnownBlockType) => {
    insertBlock(type, index)
    setOpen(false)
  }

  return (
    <div
      ref={ref}
      className={cn('group/gap relative h-5 w-full', open && 'z-30')}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Drop line during a dock drag */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center transition-opacity duration-150',
          dropping ? 'opacity-100' : 'opacity-0',
        )}
      >
        <span className="size-2.5 rounded-full border-2 border-accent bg-surface" />
        <span className="h-[3px] flex-1 rounded-full bg-accent" />
        <span className="size-2.5 rounded-full border-2 border-accent bg-surface" />
      </div>

      {/* Hover "+" (hidden while dragging) */}
      {idle && (
        <div
          className={cn(
            'absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center opacity-0 transition-opacity duration-150 group-hover/gap:opacity-100',
            open && 'opacity-100',
          )}
        >
          <span className="h-px flex-1 border-t border-dashed border-accent/50" />
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={`Insert a block at position ${index + 1}`}
            aria-expanded={open}
            className="mx-2 flex size-7 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_6px_16px_-6px_var(--accent)] transition-transform duration-150 hover:scale-110"
          >
            <Plus
              className={cn('size-4 transition-transform duration-200', open && 'rotate-45')}
              strokeWidth={2.5}
            />
          </button>
          <span className="h-px flex-1 border-t border-dashed border-accent/50" />
        </div>
      )}

      {open && (
        <div
          role="menu"
          aria-label="Choose a block"
          className="rise-in absolute top-7 left-1/2 z-40 grid w-[340px] -translate-x-1/2 grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-2 font-sans shadow-float"
        >
          {PALETTE.map((type) => {
            const meta = BLOCK_META[type]
            return (
              <button
                key={type}
                role="menuitem"
                type="button"
                onClick={() => add(type)}
                className="flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-ink-2 transition-colors hover:bg-accent-soft hover:text-accent"
              >
                <meta.icon className="size-5" strokeWidth={1.8} />
                <span className="text-[12px] font-medium">{meta.label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
