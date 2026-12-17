/**
 * Template version history.
 *
 * A snapshot (the template in its export format) is kept:
 *  - for every template the first time the app sees it ("Original"), and
 *  - every time a template's version number goes up (⌘S, or exporting edits).
 *
 * It's a separate small store, not part of undo history: restoring an old version is itself an
 * ordinary, undoable edit to the template. History is saved to localStorage next to the
 * templates, at most MAX_PER_TEMPLATE entries per template (oldest dropped first).
 */
import { create } from 'zustand'
import type { RawTemplate } from '../core/schema'
import { serializeTemplate } from '../core/serialize'
import type { EditorTemplate } from '../core/types'
import { useEditorStore } from './editorStore'

export interface VersionEntry {
  version: string
  savedAt: string
  kind: 'original' | 'saved'
  snapshot: RawTemplate
}

interface VersionState {
  byTemplate: Record<string, VersionEntry[]>
  record: (t: EditorTemplate, kind: VersionEntry['kind']) => void
  ensureBaseline: (templates: EditorTemplate[]) => void
  load: (data: Record<string, VersionEntry[]>) => void
}

export const MAX_PER_TEMPLATE = 25
const STORAGE_KEY = 'mailcraft:versions:v1'

export const useVersions = create<VersionState>()((set, get) => ({
  byTemplate: {},
  record: (t, kind) =>
    set((s) => {
      const list = s.byTemplate[t.id] ?? []
      const entry: VersionEntry = {
        version: t.meta.version.$numberLong,
        savedAt: kind === 'original' ? t.meta.updatedAt.$date : new Date().toISOString(),
        kind,
        snapshot: serializeTemplate(t),
      }
      return { byTemplate: { ...s.byTemplate, [t.id]: [...list, entry].slice(-MAX_PER_TEMPLATE) } }
    }),
  ensureBaseline: (templates) => {
    for (const t of templates) if (!get().byTemplate[t.id]?.length) get().record(t, 'original')
  },
  load: (data) => set({ byTemplate: data }),
}))

/**
 * Keep history in step with the editor store: new templates get a baseline, and a version bump
 * records a snapshot. Returns an unsubscribe function.
 */
export function startVersionTracking(): () => void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (parsed && typeof parsed === 'object')
        useVersions.getState().load(parsed as Record<string, VersionEntry[]>)
    }
  } catch {
    // Corrupt history: start fresh, templates are unaffected.
  }
  useVersions.getState().ensureBaseline(useEditorStore.getState().templates)

  const unsubEditor = useEditorStore.subscribe((state, prev) => {
    if (state.templates === prev.templates) return
    const before = new Map(prev.templates.map((t) => [t.id, t.meta.version.$numberLong]))
    const versions = useVersions.getState()
    for (const t of state.templates) {
      const old = before.get(t.id)
      if (old === undefined) versions.ensureBaseline([t])
      else if (Number(t.meta.version.$numberLong) > Number(old)) versions.record(t, 'saved')
    }
  })

  let timer: ReturnType<typeof setTimeout> | undefined
  const unsubVersions = useVersions.subscribe((s) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(s.byTemplate))
      } catch {
        // Storage full: history stays in memory for this session.
      }
    }, 500)
  })

  return () => {
    unsubEditor()
    unsubVersions()
  }
}
