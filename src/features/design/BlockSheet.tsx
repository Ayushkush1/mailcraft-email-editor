/**
 * Content settings for the selected block.
 *  - Wide screens: `embedded` at the top of the Design inspector, with Email style below it.
 *    Arranging (move, copy, remove) lives in the rail beside the email.
 *  - Small screens: `compact`, in a bottom sheet, with the arrange actions in its header.
 */
import { ArrowDown, ArrowUp, Copy, Trash2, X } from 'lucide-react'
import { safeUrl, sanitizeHtml } from '../../core/sanitize'
import { assertNever, type Block } from '../../core/types'
import { Field, IconButton, TextArea, TextInput } from '../../components/ui'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { cn } from '../../lib/cn'
import { deleteBlockWithUndo } from '../actions'
import { BLOCK_META } from '../blocks/blockMeta'

export function BlockSheet({
  block,
  compact = false,
  embedded = false,
}: {
  block: Block
  compact?: boolean
  embedded?: boolean
}) {
  const moveBlock = useEditorStore((s) => s.moveBlock)
  const duplicateBlock = useEditorStore((s) => s.duplicateBlock)
  const template = useEditorStore(selectActiveTemplate)
  const selectBlock = useEditorStore((s) => s.selectBlock)
  const meta = BLOCK_META[block.type]
  const index = template?.blocks.findIndex((b) => b.id === block.id) ?? -1
  const count = template?.blocks.length ?? 0
  const inlineEditable =
    block.type === 'header' ||
    block.type === 'paragraph' ||
    block.type === 'column' ||
    block.type === 'button'

  return (
    <div className={embedded ? '' : 'flex h-full flex-col'}>
      <div
        className={cn(
          'flex items-center gap-3',
          embedded ? 'pb-4' : 'border-b border-line px-5 py-3',
        )}
      >
        <span className="flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <meta.icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[16px] font-semibold tracking-tight text-ink">
            {meta.label}
          </p>
          <p className="text-[12px] text-muted">
            Block {index + 1} of {count}
          </p>
        </div>
        {compact ? (
          // Small screens: the rail beside the email doesn't fit, so its actions live here.
          <div className="mr-10 flex gap-0.5">
            <IconButton
              label="Move up"
              disabled={index <= 0}
              onClick={() => moveBlock(index, index - 1)}
            >
              <ArrowUp className="size-4" />
            </IconButton>
            <IconButton
              label="Move down"
              disabled={index >= count - 1}
              onClick={() => moveBlock(index, index + 1)}
            >
              <ArrowDown className="size-4" />
            </IconButton>
            <IconButton label="Duplicate" onClick={() => duplicateBlock(block.id)}>
              <Copy className="size-4" />
            </IconButton>
            <IconButton label="Remove" tone="danger" onClick={() => deleteBlockWithUndo(block.id)}>
              <Trash2 className="size-4" />
            </IconButton>
          </div>
        ) : (
          <IconButton label="Deselect (Esc)" onClick={() => selectBlock(null)}>
            <X className="size-4" />
          </IconButton>
        )}
      </div>

      <div
        key={block.id}
        className={cn('rise-in space-y-4', !embedded && 'min-h-0 flex-1 overflow-y-auto px-5 py-5')}
      >
        <BlockFields block={block} />
        {inlineEditable && (
          <p className="text-[12px] leading-relaxed text-muted">
            You can also double-click the text on the email to edit it there, including bold, italic
            and links.
          </p>
        )}
      </div>
    </div>
  )
}

const PERSONALISE_HINT = (
  <>
    Type{' '}
    <span className="rounded-md bg-stamp-soft px-1.5 py-px font-semibold text-warning">
      {'{{firstName}}'}
    </span>{' '}
    to greet each reader by name.
  </>
)

/** One form per block type. TypeScript narrows `block.props` in each case. */
function BlockFields({ block }: { block: Block }) {
  const update = useEditorStore((s) => s.updateBlockProps)
  switch (block.type) {
    case 'header':
      return (
        <Field label="Headline" hint={PERSONALISE_HINT}>
          <TextInput
            value={block.props.text}
            onChange={(e) => update(block.id, 'header', { text: e.target.value })}
          />
        </Field>
      )
    case 'paragraph':
    case 'column':
      return (
        <Field label="Text" hint={PERSONALISE_HINT}>
          <TextArea
            value={block.props.text}
            onChange={(e) => update(block.id, block.type, { text: e.target.value })}
            className="min-h-36"
          />
        </Field>
      )
    case 'image':
      return <ImageFields block={block} />
    case 'button': {
      const url = block.props.url.trim()
      const fixed = safeUrl(url)
      const note = !url
        ? 'Add a link so the button goes somewhere.'
        : fixed === '#'
          ? 'This kind of link isn’t allowed in emails and will be replaced.'
          : fixed !== url
            ? `Will be sent as ${fixed}`
            : null
      return (
        <>
          <Field label="Button text">
            <TextInput
              value={block.props.label}
              onChange={(e) => update(block.id, 'button', { label: e.target.value })}
            />
          </Field>
          <Field
            label="Opens this link"
            hint={
              note ? (
                <span className="text-warning">{note}</span>
              ) : (
                'Readers go here when they click.'
              )
            }
          >
            <TextInput
              type="url"
              value={block.props.url}
              placeholder="https://"
              onChange={(e) => update(block.id, 'button', { url: e.target.value })}
            />
          </Field>
        </>
      )
    }
    case 'divider':
      return (
        <p className="text-[14px] leading-relaxed text-muted">
          A divider is a thin line that separates sections. Change its colour and spacing in the
          Style step.
        </p>
      )
    case 'rawHtml': {
      const { removedCount } = sanitizeHtml(block.props.html)
      return (
        <Field
          label="HTML"
          hint={
            removedCount > 0 ? (
              <span className="text-warning">
                {removedCount} unsafe {removedCount === 1 ? 'part is' : 'parts are'} removed before
                readers see it (scripts, event handlers or forms).
              </span>
            ) : (
              'Scripts, event handlers and forms are always removed for safety.'
            )
          }
        >
          <TextArea
            spellCheck={false}
            value={block.props.html}
            onChange={(e) => update(block.id, 'rawHtml', { html: e.target.value })}
            className="min-h-64 font-mono text-[12px] leading-relaxed"
          />
        </Field>
      )
    }
    case 'unknown':
      return (
        <p className="text-[14px] leading-relaxed text-muted">
          This block is a “{block.props.originalType}”, which the editor can’t display. It will be
          exported exactly as it came in.
        </p>
      )
    default:
      return assertNever(block)
  }
}

/** Image: URL, alt text, a live thumbnail, and upload from your computer (stored as a data URL). */
function ImageFields({ block }: { block: Extract<Block, { type: 'image' }> }) {
  const update = useEditorStore((s) => s.updateBlockProps)
  const onFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () =>
      typeof reader.result === 'string' && update(block.id, 'image', { src: reader.result })
    reader.readAsDataURL(file)
  }
  const isData = block.props.src.startsWith('data:')
  return (
    <>
      <label className="group relative flex h-40 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-line-strong bg-surface-2 transition-colors hover:border-accent">
        {block.props.src ? (
          <img
            src={block.props.src}
            alt=""
            className="h-full w-full object-cover"
            onError={(e) => (e.currentTarget.style.opacity = '0')}
          />
        ) : null}
        <span className="absolute inset-x-3 bottom-3 rounded-xl bg-surface/90 px-3 py-2 text-center text-[13px] font-semibold text-ink-2 shadow-sm backdrop-blur transition-colors group-hover:text-accent">
          Choose an image from your computer
        </span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </label>
      <Field
        label="Or paste an image link"
        hint={isData ? 'Using an uploaded image. It is stored inside the template.' : undefined}
      >
        <TextInput
          value={isData ? '' : block.props.src}
          placeholder={isData ? 'Uploaded image' : 'https://'}
          onChange={(e) => update(block.id, 'image', { src: e.target.value })}
        />
      </Field>
      <Field
        label="Description for screen readers"
        hint="Also shown when an email app blocks images."
      >
        <TextInput
          value={block.props.alt}
          placeholder="A short description of the picture"
          onChange={(e) => update(block.id, 'image', { alt: e.target.value })}
        />
      </Field>
    </>
  )
}
