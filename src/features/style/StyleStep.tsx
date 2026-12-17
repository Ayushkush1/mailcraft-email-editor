/**
 * Step 2, Style: live preview on the left, code on the right (CSS or HTML).
 *
 * Two-way sync, single-writer rule:
 *  - CSS maps 1:1 to the template's `styles`, so every edit goes straight to the store.
 *  - HTML is generated from the blocks. While the HTML editor has focus, it is the writer:
 *    edits are parsed back into blocks (300 ms after you pause) and the store updates, but we
 *    don't push regenerated HTML back into the editor (that would move your cursor).
 *    When you leave the editor, it re-syncs to the canonical HTML.
 *  - Unknown markup becomes a Raw HTML block, so nothing you type is lost.
 */
import { Check, Code2, Info, Monitor, Paintbrush, Smartphone } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { parseHtmlBlocks } from '../../core/htmlToBlocks'
import { renderBlocksHtml } from '../../core/render'
import { cn } from '../../lib/cn'
import { formatCss } from '../../lib/formatCss'
import { Segmented } from '../../components/ui'
import { selectActiveTemplate, useEditorStore, type Device } from '../../store/editorStore'
import { PreviewFrame } from '../preview/PreviewFrame'
import { NextStep } from '../shell/NextStep'
import { CodeEditor } from './CodeEditor'

type Tab = 'css' | 'html'
const PARSE_DELAY_MS = 300

export function StyleStep() {
  const template = useEditorStore(selectActiveTemplate)
  const variables = useEditorStore((s) => s.previewVariables)
  const device = useEditorStore((s) => s.device)
  const setDevice = useEditorStore((s) => s.setDevice)
  const [tab, setTab] = useState<Tab>('css')
  if (!template) return null

  return (
    <div className="grid h-full min-h-0 grid-cols-[1fr_minmax(440px,46%)]">
      <section aria-label="Live preview" className="relative flex min-h-0 min-w-0 flex-col bg-desk">
        <div className="flex h-14 shrink-0 items-center justify-between px-6">
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-50" />
              <span className="relative inline-flex size-2 rounded-full bg-good" />
            </span>
            Updates as you type
          </p>
          <Segmented<Device>
            label="Preview width"
            value={device}
            onChange={setDevice}
            options={[
              { value: 'desktop', label: 'Desktop', icon: <Monitor className="size-3.5" /> },
              { value: 'mobile', label: 'Phone', icon: <Smartphone className="size-3.5" /> },
            ]}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-hidden px-6 pb-28">
          <div
            className={cn(
              'mx-auto h-full overflow-hidden bg-white shadow-paper transition-[max-width,border-radius] duration-300 ease-calm',
              device === 'mobile'
                ? 'max-w-[390px] rounded-[36px] ring-[10px] ring-ink'
                : 'max-w-[720px] rounded-[20px] ring-1 ring-black/5',
            )}
          >
            <PreviewFrame template={template} variables={variables} className="h-full w-full" />
          </div>
        </div>
        <NextStep />
      </section>

      <section aria-label="Code" className="flex min-h-0 flex-col border-l border-line bg-surface">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
          <Segmented<Tab>
            label="Code"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'css', label: 'Styles (CSS)', icon: <Paintbrush className="size-3.5" /> },
              { value: 'html', label: 'Content (HTML)', icon: <Code2 className="size-3.5" /> },
            ]}
          />
        </div>
        {tab === 'css' ? <CssPane key={template.id} /> : <HtmlPane key={template.id} />}
      </section>
    </div>
  )
}

function CssPane() {
  const styles = useEditorStore((s) => selectActiveTemplate(s)?.styles ?? '')
  const setStyles = useEditorStore((s) => s.setStyles)
  // Sample CSS is one long line. Formatting is offered, never applied silently: opening this
  // tab must not change the template.
  const tidy = formatCss(styles)
  return (
    <>
      {tidy !== styles && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-2.5 text-[13px]">
          <span className="text-ink-2">
            This CSS is on one line. Spread it out to make editing easier?
          </span>
          <button
            type="button"
            onClick={() => setStyles(tidy)}
            className="rounded-lg px-3 py-1.5 font-semibold text-accent transition-colors hover:bg-accent-soft"
          >
            Tidy up
          </button>
        </div>
      )}
      <div className="min-h-0 flex-1">
        <CodeEditor language="css" label="Template CSS" value={styles} onChange={setStyles} />
      </div>
      <Footnote>
        These styles apply to the whole email. Class names used by blocks: <Code>h1</Code>{' '}
        <Code>p</Code> <Code>a.button</Code> <Code>.divider</Code> <Code>.column</Code>{' '}
        <Code>.footer</Code>
      </Footnote>
    </>
  )
}

function HtmlPane() {
  const blocks = useEditorStore((s) => selectActiveTemplate(s)?.blocks ?? [])
  const setBlocks = useEditorStore((s) => s.setBlocks)
  const canonical = useMemo(() => renderBlocksHtml(blocks), [blocks])
  // Single-writer rule: while focused, the editor shows the user's draft; otherwise the HTML
  // derived from the blocks. Derived during render, so there is nothing to keep in sync.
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
    <>
      <div className="min-h-0 flex-1">
        <CodeEditor
          language="html"
          label="Email HTML"
          value={focused ? draft : canonical}
          onChange={onChange}
          onFocusChange={onFocusChange}
        />
      </div>
      <Footnote>
        {status.kind === 'pending' ? (
          <span className="flex items-center gap-1.5 text-muted">
            <span className="size-1.5 animate-pulse rounded-full bg-stamp" /> Updating the blocks…
          </span>
        ) : status.kind === 'kept' ? (
          <span className="flex items-start gap-1.5 text-warning">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            {status.count} {status.count === 1 ? 'part didn’t' : 'parts didn’t'} match a block type,
            so {status.count === 1 ? 'it is' : 'they are'} kept as Raw HTML blocks.
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-good">
            <Check className="size-3.5" /> In sync with the blocks. Each <Code>data-block</Code>{' '}
            element is one block.
          </span>
        )}
      </Footnote>
    </>
  )
}

function Footnote({ children }: { children: React.ReactNode }) {
  return (
    <div className="shrink-0 border-t border-line px-5 py-3 text-[12px] leading-relaxed text-muted">
      {children}
    </div>
  )
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-md bg-surface-2 px-1.5 py-px font-mono text-[11px] text-ink-2 ring-1 ring-line">
      {children}
    </code>
  )
}
