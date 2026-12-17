/**
 * One block on the canvas: selectable, draggable (dnd-kit sortable) and inline-editable.
 * Its actions (move, duplicate, remove) live in the SelectionRail beside the email.
 */
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { memo, useCallback, useEffect, useRef, type MouseEvent } from 'react'
import type { Block } from '../../core/types'
import { cn } from '../../lib/cn'
import { useEditorStore } from '../../store/editorStore'
import { BLOCK_META } from '../blocks/blockMeta'
import { BlockView } from './BlockView'
import { useCanvasZoom } from './zoom'

interface Props {
  block: Block
  index: number
  count: number
  /** Column blocks sit side by side, like in the sent email. */
  half: boolean
  selected: boolean
  flash: boolean
  css: string
  variables: Record<string, string>
}

export const SortableBlock = memo(function SortableBlock({
  block,
  index,
  count,
  half,
  selected,
  flash,
  css,
  variables,
}: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
  })
  const selectBlock = useEditorStore((s) => s.selectBlock)
  const updateBlockProps = useEditorStore((s) => s.updateBlockProps)
  const clearFlash = useEditorStore((s) => s.clearFlash)
  const elRef = useRef<HTMLDivElement | null>(null)
  // dnd-kit measures movement in screen pixels; inside a zoomed sheet a CSS pixel is `zoom`
  // screen pixels, so the translate is divided by the zoom to keep the block under the pointer.
  const zoom = useCanvasZoom()
  const t = transform ? { ...transform, x: transform.x / zoom, y: transform.y / zoom } : null
  const meta = BLOCK_META[block.type]

  useEffect(() => {
    if (selected) elRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selected])

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(clearFlash, 900)
    return () => clearTimeout(t)
  }, [flash, clearFlash])

  /** Inline edits write the field that holds the visible text for this block type. */
  const onText = useCallback(
    (text: string) => {
      if (block.type === 'header' || block.type === 'paragraph' || block.type === 'column')
        updateBlockProps(block.id, block.type, { text })
      else if (block.type === 'button') updateBlockProps(block.id, 'button', { label: text })
    },
    [block.id, block.type, updateBlockProps],
  )

  const onClick = (e: MouseEvent) => {
    e.stopPropagation()
    if ((e.target as HTMLElement).closest('a')) e.preventDefault() // links don't navigate while editing
    selectBlock(block.id)
  }

  return (
    <div
      ref={(node) => {
        setNodeRef(node)
        elRef.current = node
      }}
      style={{ transform: CSS.Translate.toString(t), transition }}
      onClick={onClick}
      data-block-id={block.id}
      aria-label={`${meta.label}, block ${index + 1} of ${count}`}
      aria-selected={selected}
      className={cn(
        'group/block relative rounded-lg',
        half ? 'w-1/2 px-1.5' : 'w-full',
        selected && 'z-20',
        isDragging && 'z-10 opacity-25',
        flash && 'block-glow',
      )}
    >
      {/* Outline: dashed on hover, solid when selected. Drawn outside the content so nothing shifts. */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -inset-y-2 rounded-xl border-2 transition-colors duration-150',
          half ? 'inset-x-0' : '-inset-x-2',
          selected
            ? 'border-accent'
            : 'border-transparent group-hover/block:border-dashed group-hover/block:border-accent/35',
        )}
      />

      {/* The whole block is a drag source too (a 4px threshold keeps clicks working). */}
      <div
        {...listeners}
        {...attributes}
        role="group"
        tabIndex={-1}
        className="relative cursor-grab active:cursor-grabbing"
      >
        <BlockView block={block} css={css} variables={variables} onText={onText} />
      </div>
    </div>
  )
})
