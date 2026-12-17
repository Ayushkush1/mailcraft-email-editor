/**
 * How each block looks on the editing canvas.
 *
 * Uses the same tags and class names as core/render.ts (h1, p, a.button, .divider,
 * .columns/.column), so the template's scoped CSS styles the canvas exactly like the preview.
 * Text is rendered by React (escaped automatically), with {{placeholders}} shown as pills.
 */
import { ImageOff } from 'lucide-react'
import { Fragment, memo, useState, type ReactNode } from 'react'
import { sanitizeHtml } from '../../core/sanitize'
import { assertNever, type Block, type ImageBlock } from '../../core/types'
import { EditableText } from './EditableText'
import { RawHtmlFrame } from './RawHtmlFrame'
import { RichEditableText } from './RichEditableText'

interface Props {
  block: Block
  css: string
  variables: Record<string, string>
  /** Called with new text when the user edits inline (header, paragraph, column, button label). */
  onText: (text: string) => void
}

export const BlockView = memo(function BlockView({ block, css, variables, onText }: Props) {
  const editable = (text: string, multiline: boolean) => (
    <EditableText value={text} onChange={onText} multiline={multiline}>
      {richText(text, variables)}
    </EditableText>
  )
  // Paragraphs and columns allow inline formatting (bold, italic, underline, links).
  const rich = (text: string) => (
    <RichEditableText value={text} onChange={onText} variables={variables} />
  )
  switch (block.type) {
    case 'header':
      return <h1>{editable(block.props.text, false)}</h1>
    case 'paragraph':
      return <p>{rich(block.props.text)}</p>
    case 'image':
      return <CanvasImage block={block} />
    case 'button':
      return (
        <div style={{ textAlign: 'center' }}>
          <a className="button" href={block.props.url || '#'} tabIndex={-1}>
            {editable(block.props.label, false)}
          </a>
        </div>
      )
    case 'divider':
      // Padding gives a thin line a comfortable click target.
      return (
        <div className="py-1">
          <div className="divider" />
        </div>
      )
    case 'column':
      return (
        <table className="columns" role="presentation">
          <tbody>
            <tr>
              <td className="column" style={{ width: '100%' }}>
                {rich(block.props.text)}
              </td>
            </tr>
          </tbody>
        </table>
      )
    case 'rawHtml':
      return (
        <>
          <RawHtmlFrame block={block} css={css} variables={variables} />
          <RemovedBadge html={block.props.html} />
        </>
      )
    case 'unknown':
      return (
        <div className="m-2 rounded-lg border border-dashed border-line-strong bg-surface-2 px-4 py-3 font-sans text-xs text-muted">
          Unsupported block type “{block.props.originalType}”. It is kept unchanged on export.
        </div>
      )
    default:
      return assertNever(block)
  }
})

const VAR_SPLIT = /(\{\{\s*[a-zA-Z_][\w.]*\s*\}\})/g

/** Text with newlines as <br> and {{vars}} as pills showing the preview value on hover. */
function richText(text: string, variables: Record<string, string>): ReactNode {
  if (!text) return <span className="opacity-40">Empty</span>
  return text.split('\n').map((line, li) => (
    <Fragment key={li}>
      {li > 0 && <br />}
      {line.split(VAR_SPLIT).map((part, pi) => {
        const m = part.match(/^\{\{\s*([\w.]+)\s*\}\}$/)
        if (!m) return part
        const key = m[1] ?? ''
        return (
          <span
            key={pi}
            title={variables[key] ? `Preview value: ${variables[key]}` : 'No preview value'}
            // currentColor-based, so the pill adapts to any template's text colour (light or dark email).
            style={{
              background: 'color-mix(in srgb, currentColor 12%, transparent)',
              border: '1px dashed color-mix(in srgb, currentColor 45%, transparent)',
            }}
            className="mx-0.5 inline-block rounded-md px-1.5 align-middle font-sans text-[0.62em] leading-[1.6] font-semibold tracking-wide"
          >
            {key}
          </span>
        )
      })}
    </Fragment>
  ))
}

function CanvasImage({ block }: { block: ImageBlock }) {
  const [failed, setFailed] = useState<string | null>(null)
  const src = block.props.src
  if (!src || failed === src) {
    return (
      <div className="mx-auto my-4 flex aspect-[2/1] w-full max-w-[560px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#d9d5cd] bg-[#f4f2ee] px-6 text-center font-sans text-[#8a8780]">
        <ImageOff className="size-6" strokeWidth={1.5} />
        <span className="text-sm font-medium text-[#4a4843]">
          {src ? 'This image can’t be loaded' : 'No image yet'}
        </span>
        {src && <span className="max-w-full truncate text-xs">{src}</span>}
        <span className="text-xs">Select this block to set a new image.</span>
      </div>
    )
  }
  return <img src={src} alt={block.props.alt} onError={() => setFailed(src)} draggable={false} />
}

function RemovedBadge({ html }: { html: string }) {
  const { removedCount } = sanitizeHtml(html)
  if (removedCount === 0) return null
  return (
    <span className="absolute bottom-1 left-1 rounded-md bg-[#b7802a] px-1.5 py-0.5 font-sans text-[10px] font-medium text-white">
      {removedCount} unsafe {removedCount === 1 ? 'part' : 'parts'} removed
    </span>
  )
}
