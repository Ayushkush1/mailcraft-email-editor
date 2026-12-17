/**
 * One block on the canvas: selectable, draggable (dnd-kit sortable), with a floating toolbar.
 */
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, Copy, GripVertical, Trash2 } from 'lucide-react'
import { memo, useEffect, useRef, type MouseEvent } from 'react'
import type { Block } from '../../core/types'
import { cn } from '../../lib/cn'
import { useEditorStore } from '../../store/editorStore'
import { deleteBlockWithUndo } from '../actions'
import { BLOCK_META } from '../blocks/blockMeta'
import { BlockView } from './BlockView'

interface Props {
  block: Block
  index: number
  count: number
  selected: boolean
  flash: boolean
  css: string
  variables: Record<string, string>
}

export const SortableBlock = memo(function SortableBlock({
  block,
  index,
  count,
  selected,
  flash,
  css,
  variables,
}: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: block.id,
  })
  const selectBlock = useEditorStore((s) => s.selectBlock)
  const moveBlock = useEditorStore((s) => s.moveBlock)
  const duplicateBlock = useEditorStore((s) => s.duplicateBlock)
  const clearFlash = useEditorStore((s) => s.clearFlash)
  const elRef = useRef<HTMLDivElement | null>(null)
  const meta = BLOCK_META[block.type]

  // Keep the selected block in view (keyboard navigation, click-to-add).
  useEffect(() => {
    if (selected) elRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selected])

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(clearFlash, 900)
    return () => clearTimeout(t)
  }, [flash, clearFlash])

  const onClick = (e: MouseEvent) => {
    e.stopPropagation()
    // Links inside the email must not navigate away while editing.
    if ((e.target as HTMLElement).closest('a')) e.preventDefault()
    selectBlock(block.id)
  }

  const stop = (fn: () => void) => (e: MouseEvent) => {
    e.stopPropagation()
    fn()
  }

  return (
    <div
      ref={(node) => {
        setNodeRef(node)
        elRef.current = node
      }}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onClick={onClick}
      data-block-id={block.id}
      aria-label={`${meta.label} block, ${index + 1} of ${count}`}
      aria-selected={selected}
      className={cn(
        'group/block relative rounded-md',
        isDragging && 'z-10 opacity-30',
        flash && 'block-glow',
      )}
    >
      {/* Hover / selection outline, drawn outside the content so it never shifts layout. */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -inset-1.5 rounded-lg transition-all duration-150 ease-calm',
          selected
            ? 'ring-[1.5px] ring-accent'
            : 'ring-1 ring-transparent group-hover/block:ring-accent/40 group-hover/block:ring-dashed',
        )}
      />

      {/* Type label */}
      <span
        className={cn(
          'pointer-events-none absolute -top-[26px] left-0 z-20 flex h-5 items-center gap-1 rounded-md px-1.5 font-sans text-[11px] font-medium transition-opacity duration-150',
          selected
            ? 'bg-accent text-accent-ink opacity-100'
            : 'bg-ink/75 text-bg opacity-0 group-hover/block:opacity-100',
        )}
      >
        <meta.icon className="size-3" />
        {meta.label}
      </span>

      {/* Floating toolbar */}
      <div
        className={cn(
          'absolute -top-[30px] right-0 z-20 flex items-center gap-0.5 rounded-lg border border-line bg-surface p-0.5 font-sans shadow-float transition-all duration-150 ease-calm',
          selected ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1 opacity-0',
        )}
      >
        <ToolbarButton
          label="Drag to move"
          className="cursor-grab active:cursor-grabbing"
          refFn={setActivatorNodeRef}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Move up (⌥↑)"
          disabled={index === 0}
          onClick={stop(() => moveBlock(index, index - 1))}
        >
          <ArrowUp className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Move down (⌥↓)"
          disabled={index === count - 1}
          onClick={stop(() => moveBlock(index, index + 1))}
        >
          <ArrowDown className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton label="Duplicate (⌘D)" onClick={stop(() => duplicateBlock(block.id))}>
          <Copy className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Delete (⌫)"
          danger
          onClick={stop(() => deleteBlockWithUndo(block.id))}
        >
          <Trash2 className="size-3.5" />
        </ToolbarButton>
      </div>

      {/* The whole block is also a drag source (4px threshold keeps clicks working). */}
      <div {...listeners} className="relative cursor-default">
        <BlockView block={block} css={css} variables={variables} />
      </div>
    </div>
  )
})

function ToolbarButton({
  label,
  danger,
  className,
  refFn,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  danger?: boolean
  refFn?: (el: HTMLElement | null) => void
}) {
  return (
    <button
      ref={refFn}
      type="button"
      aria-label={label}
      data-tip={label}
      className={cn(
        'flex size-6 items-center justify-center rounded-md text-muted transition-colors duration-150 disabled:opacity-30',
        danger ? 'hover:bg-danger-soft hover:text-danger' : 'hover:bg-accent-soft hover:text-ink',
        className,
      )}
      {...rest}
    />
  )
}
