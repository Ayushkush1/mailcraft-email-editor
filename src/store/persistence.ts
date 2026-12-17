/**
 * Autosave to localStorage, so work survives a refresh (there is no backend).
 *
 * We store the templates in the same JSON format we export, and on startup we load them back
 * through the same `parseTemplates` validation used for file import. One code path for all
 * untrusted input, even our own storage (it can be edited in devtools or be from an old version).
 */
import sample from '../data/user_templates.json'
import { parseTemplates } from '../core/parse'
import { serializeTemplate } from '../core/serialize'
import type { EditorTemplate, ImportIssue } from '../core/types'
import { useEditorStore, type Theme } from './editorStore'

const STORAGE_KEY = 'mailcraft:v1'
const SAVE_DELAY_MS = 600

interface Stored {
  templates: unknown
  activeId: string | null
  dirtyIds: string[]
  theme: Theme
}

export function loadInitialState(): {
  templates: EditorTemplate[]
  issues: ImportIssue[]
  activeId: string | null
  dirtyIds: string[]
  theme: Theme
} {
  const systemTheme: Theme = window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const stored = JSON.parse(raw) as Partial<Stored>
      const { templates, issues } = parseTemplates(stored.templates)
      if (templates.length > 0) {
        return {
          templates,
          issues,
          activeId: stored.activeId ?? templates[0]?.id ?? null,
          dirtyIds: Array.isArray(stored.dirtyIds) ? stored.dirtyIds : [],
          theme: stored.theme === 'dark' || stored.theme === 'light' ? stored.theme : systemTheme,
        }
      }
    }
  } catch {
    // Corrupt storage: fall through to the sample data.
  }
  const { templates, issues } = parseTemplates(sample)
  return { templates, issues, activeId: templates[0]?.id ?? null, dirtyIds: [], theme: systemTheme }
}

/** Start autosaving. Returns an unsubscribe function. */
export function startAutosave(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  return useEditorStore.subscribe((state, prev) => {
    const changed =
      state.templates !== prev.templates ||
      state.activeId !== prev.activeId ||
      state.theme !== prev.theme ||
      state.dirtyIds !== prev.dirtyIds
    if (!changed) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      const s = useEditorStore.getState()
      const payload: Stored = {
        templates: s.templates.map((t) => serializeTemplate(t)),
        activeId: s.activeId,
        dirtyIds: s.dirtyIds,
        theme: s.theme,
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
        s.markSaved()
      } catch {
        // Quota exceeded (e.g. huge data-URL images). Editing still works; we just can't persist.
      }
    }, SAVE_DELAY_MS)
  })
}

export function resetToSampleData(): void {
  localStorage.removeItem(STORAGE_KEY)
  const { templates, issues } = parseTemplates(sample)
  useEditorStore.getState().setTemplates(templates, issues)
  useEditorStore.setState({ dirtyIds: [] })
  useEditorStore.temporal.getState().clear()
}
