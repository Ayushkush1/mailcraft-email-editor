/**
 * The exact email HTML inside a locked-down iframe. Used by Style and Review.
 *
 * Isolation: `sandbox="allow-same-origin"` without `allow-scripts`, plus the no-script CSP that
 * render.ts puts in the document. The template's CSS lives only inside the frame.
 *
 * Smoothness: swapping `srcdoc` on every keystroke would reload the frame and jump it to the top.
 * We rewrite the existing document instead, keep the scroll position, and debounce slightly.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { renderEmailDocument } from '../../core/render'
import type { EditorTemplate } from '../../core/types'
import { cn } from '../../lib/cn'

const DEBOUNCE_MS = 120

export function PreviewFrame({
  template,
  variables,
  className,
  title = 'Email preview',
}: {
  template: EditorTemplate
  variables: Record<string, string>
  className?: string
  title?: string
}) {
  const html = useMemo(
    () =>
      renderEmailDocument(template.blocks, template.styles, {
        variables,
        markers: false,
        title: template.meta.name,
      }),
    [template.blocks, template.styles, template.meta.name, variables],
  )
  const ref = useRef<HTMLIFrameElement>(null)
  const [initial] = useState(html) // first paint via srcdoc; later updates rewrite in place

  useEffect(() => {
    const t = setTimeout(() => {
      const frame = ref.current
      const doc = frame?.contentDocument
      if (!frame || !doc?.body) return
      const y = frame.contentWindow?.scrollY ?? 0
      doc.open()
      doc.write(html)
      doc.close()
      frame.contentWindow?.scrollTo(0, y)
    }, DEBOUNCE_MS)
    return () => clearTimeout(t)
  }, [html])

  return (
    <iframe
      ref={ref}
      title={title}
      sandbox="allow-same-origin"
      srcDoc={initial}
      className={cn('block border-0 bg-white', className)}
    />
  )
}
