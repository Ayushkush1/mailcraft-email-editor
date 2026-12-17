/**
 * Shows a rawHtml block on the canvas inside its own sandboxed iframe.
 *
 * User HTML never enters the editor's own DOM. The frame has no `allow-scripts`, carries the
 * no-script CSP from render.ts, and gets the template CSS so it looks the same as the preview.
 * `allow-same-origin` (without scripts) only lets us read its height to size it to its content.
 * `pointer-events: none` lets clicks fall through to the block, so it can be selected and dragged.
 */
import { memo, useEffect, useRef, useState } from 'react'
import { renderEmailDocument } from '../../core/render'
import type { RawHtmlBlock } from '../../core/types'

export const RawHtmlFrame = memo(function RawHtmlFrame({
  block,
  css,
  variables,
}: {
  block: RawHtmlBlock
  css: string
  variables: Record<string, string>
}) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(48)
  const srcDoc = renderEmailDocument([block], css, { bare: true, markers: false, variables })

  useEffect(() => {
    const frame = ref.current
    if (!frame) return
    let observer: ResizeObserver | undefined
    const measure = () => {
      const doc = frame.contentDocument
      if (!doc?.body) return
      setHeight(Math.max(24, Math.ceil(doc.documentElement.scrollHeight)))
      observer?.disconnect()
      observer = new ResizeObserver(() =>
        setHeight(Math.max(24, Math.ceil(doc.documentElement.scrollHeight))),
      )
      observer.observe(doc.body)
    }
    frame.addEventListener('load', measure)
    return () => {
      frame.removeEventListener('load', measure)
      observer?.disconnect()
    }
  }, [])

  return (
    <iframe
      ref={ref}
      title="Custom HTML block"
      sandbox="allow-same-origin"
      srcDoc={srcDoc}
      // Same colour scheme as the email inside, so the browser keeps the frame transparent in dark mode.
      style={{ height, colorScheme: 'light' }}
      className="pointer-events-none block w-full border-0 bg-transparent transition-[height] duration-200"
    />
  )
})
