/**
 * Inline text editing on the canvas: double-click a headline, paragraph, column or button label
 * and type right there.
 *
 * While editing, the element is a `contentEditable="plaintext-only"` span that React does NOT
 * re-render (we set its text once, then only read from it). Re-rendering a contentEditable
 * while typing would reset the caret to the start. Each keystroke still updates the store, so
 * the inspector, preview and code view follow live, and typing groups into one undo step.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export function EditableText({
  value,
  onChange,
  multiline,
  children,
}: {
  value: string
  onChange: (text: string) => void
  multiline: boolean
  /** What to show when not editing (formatted text with placeholder pills). */
  children: ReactNode
}) {
  const [editing, setEditing] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!editing || !el) return
    el.textContent = value
    el.focus()
    // Put the caret at the end.
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
    // Only when editing starts: `value` changes come from this element itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  if (!editing) {
    return (
      <span
        onDoubleClick={() => setEditing(true)}
        className="cursor-text"
        title="Double-click to edit"
      >
        {children}
      </span>
    )
  }

  return (
    <span
      key="edit"
      ref={ref}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-multiline={multiline}
      aria-label="Edit text"
      // Stop the block's drag listeners from treating text selection as a drag.
      onPointerDown={(e) => e.stopPropagation()}
      onInput={(e) => onChange(e.currentTarget.innerText.replace(/\n$/, ''))}
      onBlur={() => setEditing(false)}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (!multiline || e.metaKey || e.ctrlKey))) {
          e.preventDefault()
          e.currentTarget.blur()
        }
      }}
      className="cursor-text rounded-sm whitespace-pre-wrap outline-2 outline-offset-4 outline-[color-mix(in_srgb,var(--accent)_55%,transparent)] outline-dashed"
    />
  )
}
