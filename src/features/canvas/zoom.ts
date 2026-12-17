/**
 * Canvas zoom. "Fit" (the default) scales the email so the whole sheet is visible without
 * scrolling, between 40% and 100%. Fixed steps are for looking closer or further away.
 */
import { createContext, useContext } from 'react'
import { useEditorStore } from '../../store/editorStore'

export const ZOOM_STEPS = [0.4, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5] as const
export const MIN_FIT = 0.4

/** The zoom the canvas is drawn at right now. */
export const ZoomContext = createContext(1)
export const useCanvasZoom = () => useContext(ZoomContext)

export function effectiveZoom(): number {
  const { canvasZoom, canvasFit } = useEditorStore.getState()
  return canvasZoom === 'fit' ? canvasFit : canvasZoom
}

export function zoomIn(): void {
  const z = effectiveZoom()
  const next = ZOOM_STEPS.find((s) => s > z + 0.001) ?? ZOOM_STEPS.at(-1)!
  useEditorStore.getState().setCanvasZoom(next)
}

export function zoomOut(): void {
  const z = effectiveZoom()
  const next = [...ZOOM_STEPS].reverse().find((s) => s < z - 0.001) ?? ZOOM_STEPS[0]
  useEditorStore.getState().setCanvasZoom(next)
}

export function zoomToFit(): void {
  useEditorStore.getState().setCanvasZoom('fit')
}

/** Fit the sheet into the visible area, leaving room for the mode switch and next-step bar. */
export function computeFit(
  view: { width: number; height: number },
  sheet: { width: number; height: number },
): number {
  if (!sheet.width || !sheet.height) return 1
  const byHeight = (view.height - 64 - 88) / sheet.height
  const byWidth = (view.width - 2 * 88) / sheet.width
  const fit = Math.min(1, byHeight, byWidth)
  return Math.max(MIN_FIT, Math.floor(fit * 100) / 100)
}
