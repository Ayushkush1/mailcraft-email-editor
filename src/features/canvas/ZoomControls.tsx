/** Zoom out, current zoom, zoom in, and Fit: a small pill at the top right of the canvas. */
import { Maximize2, Minus, Plus } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useEditorStore } from '../../store/editorStore'
import { ZOOM_STEPS, zoomIn, zoomOut, zoomToFit } from './zoom'

export function ZoomControls() {
  const canvasZoom = useEditorStore((s) => s.canvasZoom)
  const canvasFit = useEditorStore((s) => s.canvasFit)
  const fit = canvasZoom === 'fit'
  const zoom = fit ? canvasFit : canvasZoom
  const btn =
    'flex size-8 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-accent-soft hover:text-ink disabled:opacity-30'
  return (
    <div
      role="group"
      aria-label="Zoom"
      className="absolute top-3 right-4 z-20 flex items-center gap-0.5 rounded-2xl border border-line bg-surface/85 p-1 shadow-float backdrop-blur-md"
    >
      <button
        type="button"
        className={btn}
        onClick={zoomOut}
        disabled={zoom <= ZOOM_STEPS[0]}
        aria-label="Zoom out (⌘−)"
        data-tip="Zoom out (⌘−)"
      >
        <Minus className="size-4" />
      </button>
      <span
        className="w-12 text-center text-[13px] font-semibold text-ink tabular-nums"
        aria-live="polite"
      >
        {Math.round(zoom * 100)}%
      </span>
      <button
        type="button"
        className={btn}
        onClick={zoomIn}
        disabled={zoom >= ZOOM_STEPS.at(-1)!}
        aria-label="Zoom in (⌘+)"
        data-tip="Zoom in (⌘+)"
      >
        <Plus className="size-4" />
      </button>
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <button
        type="button"
        onClick={zoomToFit}
        aria-pressed={fit}
        data-tip="Fit the email to the screen (⌘0)"
        className={cn(
          'flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold transition-colors',
          fit ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:bg-accent-soft hover:text-ink',
        )}
      >
        <Maximize2 className="size-3.5" />
        Fit
      </button>
    </div>
  )
}
