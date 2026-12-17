/**
 * Global keyboard shortcuts. ⌘ on Mac, Ctrl elsewhere.
 * Block shortcuts (arrows, delete, duplicate) are ignored while typing in a field, so they
 * never fight with normal text editing. Undo/redo always go to our store, so they also undo
 * inspector edits consistently.
 */
import { useEffect } from 'react'
import { redo, STEPS, undo, useEditorStore } from '../store/editorStore'
import { deleteBlockWithUndo, saveVersion } from './actions'
import { zoomIn, zoomOut, zoomToFit } from './canvas/zoom'

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  return (
    el.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) ||
    !!el.closest('.cm-editor')
  )
}

export function useShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()
      const s = useEditorStore.getState()

      // Inside the code editor, CodeMirror's own undo applies (its changes flow to the store).
      const inCode = !!(e.target as HTMLElement | null)?.closest?.('.cm-editor')
      if (mod && e.shiftKey && key === 'e') {
        e.preventDefault()
        s.setExportOpen(true)
        return
      }
      if (mod && /^[1-2]$/.test(key)) {
        e.preventDefault()
        const step = STEPS[Number(key) - 1]
        if (step) s.setStep(step)
        return
      }
      // Canvas zoom on the Design step (instead of zooming the whole browser page).
      if (
        mod &&
        s.step === 'design' &&
        (key === '=' || key === '+' || key === '-' || key === '0')
      ) {
        e.preventDefault()
        if (key === '-') zoomOut()
        else if (key === '0') zoomToFit()
        else zoomIn()
        return
      }
      if (inCode) return
      if (mod && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (mod && key === 'y') {
        e.preventDefault()
        redo()
        return
      }
      if (mod && key === 's') {
        e.preventDefault()
        saveVersion()
        return
      }
      if (isTyping(e.target)) return

      // Block shortcuts only make sense where blocks are on screen.
      if (s.step !== 'design') return
      const selected = s.selectedBlockId
      if (mod && key === 'd' && selected) {
        e.preventDefault()
        s.duplicateBlock(selected)
      } else if ((key === 'delete' || key === 'backspace') && selected) {
        e.preventDefault()
        deleteBlockWithUndo(selected)
      } else if (e.altKey && (key === 'arrowup' || key === 'arrowdown')) {
        e.preventDefault()
        s.moveSelectedBlock(key === 'arrowup' ? -1 : 1)
      } else if (!mod && (key === 'arrowup' || key === 'arrowdown')) {
        e.preventDefault()
        s.selectAdjacentBlock(key === 'arrowup' ? -1 : 1)
      } else if (key === 'escape') {
        s.selectBlock(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
