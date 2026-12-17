/**
 * Live preview: the exact HTML we'd export, inside a locked-down iframe.
 *
 * Isolation: `sandbox="allow-same-origin"` without `allow-scripts`, plus the CSP inside the
 * document (render.ts). The template's CSS lives only inside the frame.
 *
 * Smoothness: replacing `srcdoc` on every keystroke would reload the frame and jump it to the
 * top. Instead we rewrite the existing document and restore the scroll position, after a short
 * debounce so typing stays fluid.
 */
import { Monitor, Smartphone } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { renderEmailDocument } from '../../core/render'
import { cn } from '../../lib/cn'
import { Segmented } from '../../components/ui'
import { selectActiveTemplate, useEditorStore, type Device } from '../../store/editorStore'

const DEBOUNCE_MS = 120

export function PreviewPane() {
  const template = useEditorStore(selectActiveTemplate)
  const device = useEditorStore((s) => s.device)
  const setDevice = useEditorStore((s) => s.setDevice)
  const variables = useEditorStore((s) => s.previewVariables)
  const setVariable = useEditorStore((s) => s.setPreviewVariable)

  const html = useMemo(
    () =>
      template
        ? renderEmailDocument(template.blocks, template.styles, {
            variables,
            markers: false,
            title: template.meta.name,
          })
        : '',
    [template, variables],
  )

  return (
    <div className="flex h-full min-w-0 flex-col bg-desk">
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/70 px-4 backdrop-blur">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-40" />
            <span className="relative inline-flex size-2 rounded-full bg-accent" />
          </span>
          <span className="text-xs font-medium text-ink-2">Live preview</span>
        </div>
        <div className="flex items-center gap-2">
          <label
            className="hidden items-center gap-1.5 text-xs text-muted xl:flex"
            data-tip="Value used for {{firstName}}"
          >
            <span className="font-mono">firstName</span>
            <input
              value={variables.firstName ?? ''}
              onChange={(e) => setVariable('firstName', e.target.value)}
              className="h-7 w-24 rounded-md border border-line bg-surface px-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <Segmented<Device>
            label="Preview width"
            value={device}
            onChange={setDevice}
            options={[
              { value: 'desktop', label: 'Desktop', icon: <Monitor className="size-3.5" /> },
              { value: 'mobile', label: 'Mobile', icon: <Smartphone className="size-3.5" /> },
            ]}
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div
          className={cn(
            'mx-auto h-full transition-[max-width,border-radius] duration-300 ease-calm',
            device === 'mobile'
              ? 'max-h-[780px] max-w-[391px] rounded-[40px] border-8 border-ink/85 bg-ink/85 shadow-float'
              : 'max-w-[760px] rounded-xl shadow-[0_8px_30px_-12px_rgb(0_0_0/0.18)] ring-1 ring-black/5',
          )}
        >
          <PreviewFrame
            html={html}
            rounded={device === 'mobile' ? 'rounded-[32px]' : 'rounded-xl'}
          />
        </div>
      </div>
    </div>
  )
}

function PreviewFrame({ html, rounded }: { html: string; rounded: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  // First paint goes through srcdoc; later updates rewrite the document in place.
  const [initial] = useState(html)

  useEffect(() => {
    const timer = setTimeout(() => {
      const doc = ref.current?.contentDocument
      if (!doc || !doc.body) return
      const scrollY = ref.current?.contentWindow?.scrollY ?? 0
      doc.open()
      doc.write(html)
      doc.close()
      ref.current?.contentWindow?.scrollTo(0, scrollY)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [html])

  return (
    <iframe
      ref={ref}
      title="Email preview"
      sandbox="allow-same-origin"
      srcDoc={initial}
      className={cn('block h-full min-h-[480px] w-full border-0 bg-white', rounded)}
    />
  )
}
