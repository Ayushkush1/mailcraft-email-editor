/**
 * Inline rich-text editing for paragraphs and columns: double-click, type, and use the small
 * format bar (or ⌘B / ⌘I / ⌘U) for bold, italic, underline and links.
 *
 * Like EditableText, the editing element is not re-rendered by React while you type (that would
 * reset the caret); we set its HTML once and read it back on every input. Whatever the browser
 * produces is passed through htmlToRichText, which keeps only the allow-listed inline tags.
 */
import { Bold, Italic, Link2, RemoveFormatting, Underline } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { escapeHtml, safeUrl } from '../../core/sanitize'
import { htmlToRichText, richTextToHtml } from '../../core/richText'

/** {{firstName}} shown as a pill on the canvas (key is \w and dots only, escaped anyway). */
function pill(key: string, variables: Record<string, string>): string {
  const title = variables[key] ? `Preview value: ${variables[key]}` : 'No preview value'
  return `<span title="${escapeHtml(title)}" style="background:color-mix(in srgb,currentColor 12%,transparent);border:1px dashed color-mix(in srgb,currentColor 45%,transparent);display:inline-block;border-radius:6px;padding:0 6px;margin:0 2px;vertical-align:middle;font-family:var(--font-sans);font-size:0.62em;line-height:1.6;font-weight:600;letter-spacing:0.02em">${escapeHtml(key)}</span>`
}

export function RichEditableText({
  value,
  onChange,
  variables,
}: {
  value: string
  onChange: (text: string) => void
  variables: Record<string, string>
}) {
  const [editing, setEditing] = useState(false)
  const [linkDraft, setLinkDraft] = useState<string | null>(null)
  const wrapper = useRef<HTMLSpanElement>(null)
  const editor = useRef<HTMLSpanElement>(null)
  const savedRange = useRef<Range | null>(null)

  useLayoutEffect(() => {
    const el = editor.current
    if (!editing || !el) return
    el.innerHTML = richTextToHtml(value)
    el.focus()
    document.execCommand('styleWithCSS', false, 'false') // <b>/<i>, not <span style>
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    // Only when editing starts: later `value` changes come from this element itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  const emit = () => editor.current && onChange(htmlToRichText(editor.current.innerHTML))

  const format = (command: 'bold' | 'italic' | 'underline' | 'removeFormat') => {
    document.execCommand(command)
    if (command === 'removeFormat') document.execCommand('unlink')
    emit()
  }

  const startLink = () => {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return
    savedRange.current = sel.getRangeAt(0).cloneRange()
    setLinkDraft('https://')
  }

  const applyLink = () => {
    const url = safeUrl(linkDraft ?? '')
    const range = savedRange.current
    setLinkDraft(null)
    editor.current?.focus()
    if (range) {
      window.getSelection()?.removeAllRanges()
      window.getSelection()?.addRange(range)
    }
    if (url !== '#') document.execCommand('createLink', false, url)
    emit()
  }

  if (!editing) {
    return (
      <span
        key="view"
        onDoubleClick={() => setEditing(true)}
        className="cursor-text"
        title="Double-click to edit"
        // Allow-listed inline HTML only (see core/richText.ts), so this is safe to insert.
        dangerouslySetInnerHTML={{
          __html: value
            ? richTextToHtml(value, { placeholder: (k) => pill(k, variables) })
            : '<span style="opacity:.4">Empty</span>',
        }}
      />
    )
  }

  return (
    <span key="edit" ref={wrapper} className="relative block">
      <span
        role="toolbar"
        aria-label="Text formatting"
        onMouseDown={(e) => {
          // Keep the text selection while clicking the bar (but let the link field take focus).
          if (!(e.target as HTMLElement).closest('input')) e.preventDefault()
        }}
        className="absolute -top-12 left-0 z-30 flex items-center gap-0.5 rounded-xl border border-line bg-surface p-1 font-sans text-[13px] text-ink shadow-float"
      >
        {linkDraft === null ? (
          <>
            <FormatButton label="Bold (⌘B)" onClick={() => format('bold')}>
              <Bold className="size-4" />
            </FormatButton>
            <FormatButton label="Italic (⌘I)" onClick={() => format('italic')}>
              <Italic className="size-4" />
            </FormatButton>
            <FormatButton label="Underline (⌘U)" onClick={() => format('underline')}>
              <Underline className="size-4" />
            </FormatButton>
            <FormatButton label="Link (select text first)" onClick={startLink}>
              <Link2 className="size-4" />
            </FormatButton>
            <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
            <FormatButton label="Clear formatting" onClick={() => format('removeFormat')}>
              <RemoveFormatting className="size-4" />
            </FormatButton>
          </>
        ) : (
          <span className="flex items-center gap-1 px-1">
            <input
              autoFocus
              aria-label="Link address"
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation()
                if (e.key === 'Enter') applyLink()
                if (e.key === 'Escape') setLinkDraft(null)
              }}
              className="h-7 w-56 rounded-lg border border-line bg-surface-2 px-2 text-[13px] text-ink focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={applyLink}
              className="h-7 rounded-lg bg-accent px-2.5 text-[12px] font-semibold text-accent-ink"
            >
              Add link
            </button>
          </span>
        )}
      </span>
      <span
        ref={editor}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline
        aria-label="Edit text"
        onPointerDown={(e) => e.stopPropagation()}
        onInput={emit}
        onPaste={(e) => {
          // Paste as plain text so no foreign styles sneak in.
          e.preventDefault()
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
        }}
        onBlur={(e) => {
          if (wrapper.current?.contains(e.relatedTarget as Node)) return // moving to the format bar
          if (linkDraft !== null) return
          setEditing(false)
        }}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter' && !e.shiftKey && !(e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            document.execCommand('insertLineBreak')
          } else if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
            e.preventDefault()
            e.currentTarget.blur()
          }
        }}
        className="block cursor-text rounded-sm outline-2 outline-offset-4 outline-[color-mix(in_srgb,var(--accent)_55%,transparent)] outline-dashed"
      />
    </span>
  )
}

function FormatButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tip={label}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-accent-soft hover:text-ink"
    >
      {children}
    </button>
  )
}
