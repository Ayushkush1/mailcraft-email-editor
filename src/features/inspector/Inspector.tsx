/**
 * Right panel. Two tabs:
 *  - Block:    properties of the selected block (typed per block type)
 *  - Template: name, description, category, tags, status, and read-only record info
 * (The HTML/CSS code tab arrives in phase 3.)
 */
import { ArrowDown, ArrowUp, Copy, MousePointer2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { sanitizeHtml, safeUrl } from '../../core/sanitize'
import { assertNever, type Block } from '../../core/types'
import { Button, Field, Kbd, PanelTitle, Segmented, TextArea, TextInput } from '../../components/ui'
import { selectActiveTemplate, selectSelectedBlock, useEditorStore } from '../../store/editorStore'
import { deleteBlockWithUndo } from '../actions'
import { BLOCK_META } from '../blocks/blockMeta'

type Tab = 'block' | 'template'

export function Inspector() {
  const [tab, setTab] = useState<Tab>('block')
  const selected = useEditorStore(selectSelectedBlock)
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-12 shrink-0 items-center border-b border-line px-4">
        <Segmented<Tab>
          label="Inspector"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'block', label: 'Block' },
            { value: 'template', label: 'Template' },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8">
        {tab === 'block' ? (
          selected ? (
            <BlockInspector key={selected.id} block={selected} />
          ) : (
            <NothingSelected />
          )
        ) : (
          <TemplateSettings />
        )}
      </div>
    </div>
  )
}

function NothingSelected() {
  return (
    <div className="rise-in mt-10 flex flex-col items-center text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent">
        <MousePointer2 className="size-5" />
      </span>
      <p className="mt-3 text-[13px] font-medium text-ink">Select a block to edit it</p>
      <p className="mt-1 max-w-56 text-xs leading-relaxed text-muted">
        Click any part of the email. Its settings will appear here.
      </p>
      <dl className="mt-6 grid w-full grid-cols-[1fr_auto] gap-x-3 gap-y-2.5 rounded-xl border border-line bg-surface-2 p-4 text-left text-xs">
        <dt className="text-muted">Undo / redo</dt>
        <dd>
          <Kbd>⌘Z</Kbd> <Kbd>⇧⌘Z</Kbd>
        </dd>
        <dt className="text-muted">Select block</dt>
        <dd>
          <Kbd>↑</Kbd> <Kbd>↓</Kbd>
        </dd>
        <dt className="text-muted">Move block</dt>
        <dd>
          <Kbd>⌥↑</Kbd> <Kbd>⌥↓</Kbd>
        </dd>
        <dt className="text-muted">Duplicate</dt>
        <dd>
          <Kbd>⌘D</Kbd>
        </dd>
        <dt className="text-muted">Delete</dt>
        <dd>
          <Kbd>⌫</Kbd>
        </dd>
        <dt className="text-muted">Save version</dt>
        <dd>
          <Kbd>⌘S</Kbd>
        </dd>
      </dl>
    </div>
  )
}

function BlockInspector({ block }: { block: Block }) {
  const template = useEditorStore(selectActiveTemplate)
  const moveBlock = useEditorStore((s) => s.moveBlock)
  const duplicateBlock = useEditorStore((s) => s.duplicateBlock)
  const meta = BLOCK_META[block.type]
  const index = template?.blocks.findIndex((b) => b.id === block.id) ?? -1
  const count = template?.blocks.length ?? 0

  return (
    <div className="rise-in">
      <div className="flex items-center gap-3 py-4">
        <span className="flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <meta.icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-ink">{meta.label}</p>
          <p className="text-xs text-muted">
            Block {index + 1} of {count}
          </p>
        </div>
      </div>
      <div className="space-y-4">
        <BlockFields block={block} />
      </div>
      <PanelTitle>Arrange</PanelTitle>
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" disabled={index <= 0} onClick={() => moveBlock(index, index - 1)}>
          <ArrowUp className="size-3.5" /> Move up
        </Button>
        <Button size="sm" disabled={index >= count - 1} onClick={() => moveBlock(index, index + 1)}>
          <ArrowDown className="size-3.5" /> Move down
        </Button>
        <Button size="sm" onClick={() => duplicateBlock(block.id)}>
          <Copy className="size-3.5" /> Duplicate
        </Button>
        <Button
          size="sm"
          variant="danger"
          className="border border-line"
          onClick={() => deleteBlockWithUndo(block.id)}
        >
          <Trash2 className="size-3.5" /> Delete
        </Button>
      </div>
    </div>
  )
}

const VARIABLE_HINT = (
  <>
    Tip: type{' '}
    <code className="rounded bg-accent-soft px-1 font-mono text-accent">{'{{firstName}}'}</code> to
    personalise.
  </>
)

/** Per-type form. TypeScript narrows `block.props` in each case, so every field is type-checked. */
function BlockFields({ block }: { block: Block }) {
  const update = useEditorStore((s) => s.updateBlockProps)
  switch (block.type) {
    case 'header':
      return (
        <Field label="Headline" hint={VARIABLE_HINT}>
          <TextInput
            value={block.props.text}
            onChange={(e) => update(block.id, 'header', { text: e.target.value })}
          />
        </Field>
      )
    case 'paragraph':
    case 'column':
      return (
        <Field label="Text" hint={VARIABLE_HINT}>
          <TextArea
            value={block.props.text}
            onChange={(e) => update(block.id, block.type, { text: e.target.value })}
          />
        </Field>
      )
    case 'image':
      return (
        <>
          <Field label="Image URL" hint="Paste a link to a PNG, JPG, GIF or WebP.">
            <TextInput
              value={block.props.src}
              placeholder="https://…"
              onChange={(e) => update(block.id, 'image', { src: e.target.value })}
            />
          </Field>
          <Field
            label="Alt text"
            hint="Read aloud by screen readers and shown when images are blocked."
          >
            <TextInput
              value={block.props.alt}
              placeholder="Describe the image"
              onChange={(e) => update(block.id, 'image', { alt: e.target.value })}
            />
          </Field>
        </>
      )
    case 'button': {
      const url = block.props.url.trim()
      const fixed = safeUrl(url)
      const warn = !url
        ? 'Add a link so the button goes somewhere.'
        : fixed === '#'
          ? 'This link type is not allowed and will be replaced with “#”.'
          : fixed !== url
            ? `Will be sent as ${fixed}`
            : null
      return (
        <>
          <Field label="Label">
            <TextInput
              value={block.props.label}
              onChange={(e) => update(block.id, 'button', { label: e.target.value })}
            />
          </Field>
          <Field
            label="Link"
            hint={warn ? <span className="text-warning">{warn}</span> : 'Opens in a new tab.'}
          >
            <TextInput
              value={block.props.url}
              placeholder="https://…"
              onChange={(e) => update(block.id, 'button', { url: e.target.value })}
            />
          </Field>
        </>
      )
    }
    case 'divider':
      return (
        <p className="rounded-lg bg-surface-2 p-3 text-xs leading-relaxed text-muted">
          A divider has no settings. Style it with the <code className="font-mono">.divider</code>{' '}
          class in the template CSS.
        </p>
      )
    case 'rawHtml': {
      const { removedCount } = sanitizeHtml(block.props.html)
      return (
        <Field
          label="HTML"
          hint={
            <>
              Scripts, event handlers and forms are removed before display.
              {removedCount > 0 && (
                <span className="mt-1 block text-warning">
                  {removedCount} unsafe part(s) are currently being removed.
                </span>
              )}
            </>
          }
        >
          <TextArea
            spellCheck={false}
            value={block.props.html}
            onChange={(e) => update(block.id, 'rawHtml', { html: e.target.value })}
            className="min-h-56 font-mono text-xs"
          />
        </Field>
      )
    }
    case 'unknown':
      return (
        <p className="rounded-lg bg-surface-2 p-3 text-xs leading-relaxed text-muted">
          This block has type <code className="font-mono">{block.props.originalType}</code>, which
          the editor doesn’t support. It is kept exactly as-is when you export.
        </p>
      )
    default:
      return assertNever(block)
  }
}

const STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const

function TemplateSettings() {
  const template = useEditorStore(selectActiveTemplate)
  const updateMeta = useEditorStore((s) => s.updateMeta)
  const updateMetadata = useEditorStore((s) => s.updateMetadata)
  const [tagDraft, setTagDraft] = useState<string | null>(null)
  if (!template) return null
  const { meta } = template
  const tags = meta.metadata.tags

  return (
    <div className="rise-in space-y-4 pt-4">
      <Field label="Name">
        <TextInput value={meta.name} onChange={(e) => updateMeta({ name: e.target.value })} />
      </Field>
      <Field label="Description">
        <TextArea
          value={meta.description}
          onChange={(e) => updateMeta({ description: e.target.value })}
          className="min-h-20"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category">
          <TextInput
            value={meta.metadata.category}
            onChange={(e) => updateMetadata({ category: e.target.value })}
          />
        </Field>
        <Field label="Status">
          <select
            value={meta.status}
            onChange={(e) => updateMeta({ status: e.target.value })}
            className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-[13px] text-ink focus:border-accent focus:outline-none"
          >
            {[...new Set([...STATUSES, meta.status])].map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Tags" hint="Comma-separated.">
        <TextInput
          value={tagDraft ?? tags.join(', ')}
          onChange={(e) => setTagDraft(e.target.value)}
          onBlur={() => {
            if (tagDraft === null) return
            updateMetadata({
              tags: tagDraft
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
            })
            setTagDraft(null)
          }}
        />
      </Field>
      <PanelTitle>Record</PanelTitle>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border border-line bg-surface-2 p-3 text-xs">
        <dt className="text-muted">ID</dt>
        <dd className="truncate font-mono text-ink-2" title={meta._id}>
          {meta._id}
        </dd>
        <dt className="text-muted">Version</dt>
        <dd className="text-ink-2">{meta.version.$numberLong}</dd>
        <dt className="text-muted">Created</dt>
        <dd className="text-ink-2">{formatDate(meta.createdAt.$date)}</dd>
        <dt className="text-muted">Updated</dt>
        <dd className="text-ink-2">{formatDate(meta.updatedAt.$date)}</dd>
        <dt className="text-muted">Owner</dt>
        <dd className="truncate text-ink-2">{meta.metadata.ownership.userId || '—'}</dd>
      </dl>
    </div>
  )
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
