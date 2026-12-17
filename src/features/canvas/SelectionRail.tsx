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
  container,
  blocks,
  selectedId,
}: {
  container: RefObject<HTMLElement | null>
  blocks: Block[]
  selectedId: string | null
}) {
  const moveBlock = useEditorStore((s) => s.moveBlock)
  const duplicateBlock = useEditorStore((s) => s.duplicateBlock)
  const [top, setTop] = useState<number | null>(null)
  const index = blocks.findIndex((b) => b.id === selectedId)
  const block = blocks[index]

  // Measure where the selected block sits inside the sheet; re-measure when layout changes.
  useLayoutEffect(() => {
    const root = container.current
    if (!root || !selectedId) return setTop(null)
    const measure = () => {
      const el = root.querySelector<HTMLElement>(`[data-block-id="${selectedId}"]`)
      if (!el) return setTop(null)
      const r = el.getBoundingClientRect()
      const c = root.getBoundingClientRect()
      setTop(r.top - c.top)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    return () => ro.disconnect()
  }, [container, selectedId, blocks])

  if (!block || top === null) return null
  const meta = BLOCK_META[block.type]

  return (
    <div
      role="toolbar"
      aria-label={`${meta.label} actions`}
      onClick={(e) => e.stopPropagation()}
      style={{ top }}
      className="rise-in absolute -right-[68px] z-30 flex w-12 flex-col items-center gap-1 rounded-2xl border border-line bg-surface p-1.5 font-sans shadow-float transition-[top] duration-300 ease-calm"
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
