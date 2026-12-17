/**
 * Global keyboard shortcuts. ⌘ on Mac, Ctrl elsewhere.
 * Block shortcuts (arrows, delete, duplicate) are ignored while typing in a field, so they
 * never fight with normal text editing. Undo/redo always go to our store, so they also undo
 * inspector edits consistently.
 */
import { useEffect } from 'react'
import { redo, undo, useEditorStore } from '../store/editorStore'
import { deleteBlockWithUndo, saveVersion } from './actions'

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
      } else if (key === 'p' && !mod) {
        s.setViewMode(s.viewMode === 'preview' ? 'split' : 'preview')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
