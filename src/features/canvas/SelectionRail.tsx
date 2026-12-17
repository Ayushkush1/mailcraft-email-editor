/**
 * Actions for the selected block, in a slim vertical rail just outside the right edge of the
 * email. It follows the selected block's position but never covers the email's content.
 */
import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react'
import { useLayoutEffect, useState, type ReactNode, type RefObject } from 'react'
import type { Block } from '../../core/types'
import { cn } from '../../lib/cn'
import { useEditorStore } from '../../store/editorStore'
import { deleteBlockWithUndo } from '../actions'
import { BLOCK_META } from '../blocks/blockMeta'

export function SelectionRail({
  layer,
  sheet,
  blocks,
  selectedId,
}: {
  /** Positioned, unzoomed element the rail is placed in. */
  layer: RefObject<HTMLElement | null>
  /** The (possibly zoomed) email sheet; the rail sits just right of it. */
  sheet: RefObject<HTMLElement | null>
  blocks: Block[]
  selectedId: string | null
}) {
  const moveBlock = useEditorStore((s) => s.moveBlock)
  const duplicateBlock = useEditorStore((s) => s.duplicateBlock)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const index = blocks.findIndex((b) => b.id === selectedId)
  const block = blocks[index]

  // Measure where the selected block sits inside the sheet; re-measure when layout changes.
  // Screen rects already include the zoom, and the layer isn't zoomed, so no correction needed.
  useLayoutEffect(() => {
    const root = layer.current
    const paper = sheet.current
    if (!root || !paper || !selectedId) return setPos(null)
    const measure = () => {
      const el = paper.querySelector<HTMLElement>(`[data-block-id="${selectedId}"]`)
      if (!el) return setPos(null)
      const r = el.getBoundingClientRect()
      const l = root.getBoundingClientRect()
      const p = paper.getBoundingClientRect()
      setPos({ top: r.top - l.top, left: p.right - l.left + 16 })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(paper)
    ro.observe(root)
    return () => ro.disconnect()
  }, [layer, sheet, selectedId, blocks])

  if (!block || pos === null) return null
  const meta = BLOCK_META[block.type]

  return (
    <div
      role="toolbar"
      aria-label={`${meta.label} actions`}
      onClick={(e) => e.stopPropagation()}
      style={{ top: pos.top, left: pos.left }}
      className="rise-in absolute z-30 flex w-12 flex-col items-center gap-1 rounded-2xl border border-line bg-surface p-1.5 font-sans shadow-float transition-[top,left] duration-300 ease-calm"
    >
      <span
        className="mb-1 flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent"
        title={meta.label}
      >
        <meta.icon className="size-4" />
      </span>
      <RailButton
        label="Move up (⌥↑)"
        disabled={index === 0}
        onClick={() => moveBlock(index, index - 1)}
      >
        <ArrowUp className="size-4" />
      </RailButton>
      <RailButton
        label="Move down (⌥↓)"
        disabled={index === blocks.length - 1}
        onClick={() => moveBlock(index, index + 1)}
      >
        <ArrowDown className="size-4" />
      </RailButton>
      <RailButton label="Duplicate (⌘D)" onClick={() => duplicateBlock(block.id)}>
        <Copy className="size-4" />
      </RailButton>
      <RailButton label="Remove (⌫)" danger onClick={() => deleteBlockWithUndo(block.id)}>
        <Trash2 className="size-4" />
      </RailButton>
    </div>
  )
}

function RailButton({
  label,
  danger,
  disabled,
  onClick,
  children,
}: {
  label: string
  danger?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tip-left={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex size-9 items-center justify-center rounded-xl text-muted transition-colors duration-150 disabled:opacity-30',
        danger ? 'hover:bg-danger-soft hover:text-danger' : 'hover:bg-accent-soft hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}
