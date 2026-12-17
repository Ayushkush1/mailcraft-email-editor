/**
 * Code mode of the Design screen: the email's HTML and the template CSS, stacked in one panel
 * next to the live canvas. Edits in either update the canvas immediately.
 *
 * Sync rules:
 *  - CSS maps 1:1 to the template's `styles`. The same text the Email style controls edit.
 *  - HTML is derived from the blocks. While the HTML editor has focus it is the only writer
 *    ("single-writer rule"): edits are parsed back into blocks 300 ms after you pause, and
 *    regenerated HTML is not pushed into the editor (that would move your cursor). Unfocused,
 *    it shows the HTML derived from the blocks, computed during render.
 *  - Markup that matches no block type becomes a Raw HTML block, so nothing is lost.
 */
import { Check, Info } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { parseHtmlBlocks } from '../../core/htmlToBlocks'
import { renderBlocksHtml } from '../../core/render'
import { formatCss } from '../../lib/formatCss'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'
import { CodeEditor } from './CodeEditor'

const PARSE_DELAY_MS = 300

export function CodePanel() {
  const id = useEditorStore((s) => s.activeId)
  return (
    <div className="flex h-full min-h-0 flex-col">
      <HtmlSection key={`html-${id}`} />
      <CssSection key={`css-${id}`} />
    </div>
  )
}

function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle: string
  action?: ReactNode
}) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
      <div>
        <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
        <p className="text-[12px] text-muted">{subtitle}</p>
      </div>
      {action}
    </div>
  )
}

function HtmlSection() {
  const blocks = useEditorStore((s) => selectActiveTemplate(s)?.blocks ?? [])
  const setBlocks = useEditorStore((s) => s.setBlocks)
  const canonical = useMemo(() => renderBlocksHtml(blocks), [blocks])
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState<
    { kind: 'synced' } | { kind: 'pending' } | { kind: 'kept'; count: number }
  >({ kind: 'synced' })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const onChange = (value: string) => {
    setDraft(value)
    setStatus({ kind: 'pending' })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const current = selectActiveTemplate(useEditorStore.getState())?.blocks ?? []
      const { blocks: next, unmatched } = parseHtmlBlocks(value, current)
      setBlocks(next)
      setStatus(unmatched > 0 ? { kind: 'kept', count: unmatched } : { kind: 'synced' })
    }, PARSE_DELAY_MS)
  }

  const onFocusChange = useCallback(
    (f: boolean) => {
      if (f) setDraft(canonical) // start editing from what is on screen
      setFocused(f)
    },
    [canonical],
  )
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <section
      aria-label="Email HTML"
      className="flex min-h-0 flex-[3] flex-col border-b border-line"
    >
      <SectionHeader
        title="Content (HTML)"
        subtitle="Each element with data-block is one block on the email."
        action={<SyncStatus status={status} />}
      />
      <div className="min-h-0 flex-1">
        <CodeEditor
          language="html"
          label="Email HTML"
          value={focused ? draft : canonical}
          onChange={onChange}
          onFocusChange={onFocusChange}
        />
      </div>
      {status.kind === 'kept' && (
        <p className="flex shrink-0 items-start gap-1.5 border-t border-line bg-stamp-soft/60 px-5 py-2.5 text-[12px] text-warning">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          {status.count} {status.count === 1 ? 'part didn’t' : 'parts didn’t'} match a block type,
          so {status.count === 1 ? 'it was' : 'they were'} kept as Raw HTML.
        </p>
      )}
    </section>
  )
}

function SyncStatus({ status }: { status: { kind: string } }) {
  if (status.kind === 'pending')
    return (
      <span className="flex items-center gap-1.5 text-[12px] text-muted">
        <span className="size-1.5 animate-pulse rounded-full bg-stamp" /> Updating
      </span>
    )
  return (
    <span className="flex items-center gap-1 text-[12px] text-good">
      <Check className="size-3.5" /> In sync
    </span>
  )
}

function CssSection() {
  const styles = useEditorStore((s) => selectActiveTemplate(s)?.styles ?? '')
  const setStyles = useEditorStore((s) => s.setStyles)
  // Formatting is offered, never applied silently: opening the code must not change the template.
  const tidy = formatCss(styles)
  return (
    <section aria-label="Template CSS" className="flex min-h-0 flex-[2] flex-col">
      <SectionHeader
        title="Styles (CSS)"
        subtitle="The same styles the Email style controls change."
        action={
          tidy !== styles ? (
            <button
              type="button"
              onClick={() => setStyles(tidy)}
              className="shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent-soft"
              data-tip="Put each rule on its own line"
            >
              Tidy up
            </button>
          ) : undefined
        }
      />
      <div className="min-h-0 flex-1">
        <CodeEditor language="css" label="Template CSS" value={styles} onChange={setStyles} />
      </div>
    </section>
  )
}
