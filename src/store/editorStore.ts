/**
 * The editor store: the single source of truth.
 *
 * Every panel (canvas, inspector, code editor, preview, export) reads from here, and every edit
 * goes through one of the typed actions below. No component keeps its own copy of a template,
 * so the views cannot drift apart.
 *
 * Middleware stack:
 *  - immer:    write updates as if mutating (`block.props.text = x`); Immer produces a new
 *              immutable state with structural sharing, so unchanged parts keep their identity
 *              and React can skip re-rendering them.
 *  - temporal: zundo records past/future snapshots of `templates` only (not UI state such as
 *              selection), giving undo/redo for free. Rapid edits (typing) are grouped into one
 *              history step.
 */
import { temporal } from 'zundo'
import { create, useStore } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { cloneBlock, createBlock } from '../core/blocks'
import type { NewTemplateInput } from '../core/factory'
import { createTemplate } from '../core/factory'
import { mongoNow } from '../core/schema'
import type {
  Block,
  BlockType,
  EditorTemplate,
  ImportIssue,
  KnownBlockType,
  PropsOf,
  TemplateMeta,
} from '../core/types'

/**
 * The guided flow. Each step shows only the tools it needs:
 *   design - content and look on one screen: blocks, block settings, email style, and a
 *            Visual/Code switch for editing the HTML and CSS directly
 *   review - see it as readers will (desktop + phone) with a pre-send checklist
 * Export is not a step: it's a dialog, reachable from the top bar at any time.
 */
export const STEPS = ['design', 'review'] as const
export type Step = (typeof STEPS)[number]

/** Design step mode: visual controls, or the HTML/CSS code editors (same screen, same email). */
export type DesignMode = 'visual' | 'code'
export type Device = 'desktop' | 'mobile'
export type Theme = 'light' | 'dark'

/** The part of state that undo/redo tracks. */
interface DocState {
  templates: EditorTemplate[]
}

/** UI state: not part of undo history. */
interface UiState {
  activeId: string | null
  selectedBlockId: string | null
  /** Templates edited since their last save; their version is bumped on save/export. */
  dirtyIds: string[]
  importIssues: ImportIssue[]
  lastSavedAt: number | null
  /** Block that should briefly glow (just added or moved). */
  flashBlockId: string | null
  step: Step
  /** Export dialog open? */
  exportOpen: boolean
  designMode: DesignMode
  device: Device
  theme: Theme
  previewVariables: Record<string, string>
  /** Canvas zoom: 'fit' sizes the whole email to the visible area; a number is a fixed scale. */
  canvasZoom: 'fit' | number
  /** The scale that currently fits the email in view (measured by the canvas). */
  canvasFit: number
}

interface Actions {
  // templates
  setTemplates: (templates: EditorTemplate[], issues?: ImportIssue[]) => void
  importTemplates: (templates: EditorTemplate[], issues: ImportIssue[]) => void
  selectTemplate: (id: string) => void
  createTemplate: (input: NewTemplateInput) => string
  updateMeta: (patch: Partial<TemplateMeta>) => void
  updateMetadata: (patch: Partial<TemplateMeta['metadata']>) => void
  setStyles: (css: string) => void
  setBlocks: (blocks: Block[]) => void
  commitSave: () => void
  /** Bring back an earlier version's content (blocks, styles, name, details). Undoable. */
  restoreVersion: (id: string, from: EditorTemplate) => void
  // blocks
  addBlock: (type: KnownBlockType, index?: number) => string | null
  moveBlock: (fromIndex: number, toIndex: number) => void
  duplicateBlock: (id: string) => void
  removeBlock: (id: string) => void
  updateBlockProps: <T extends BlockType>(id: string, type: T, patch: Partial<PropsOf<T>>) => void
  selectBlock: (id: string | null) => void
  selectAdjacentBlock: (direction: -1 | 1) => void
  moveSelectedBlock: (direction: -1 | 1) => void
  // ui
  setStep: (step: Step) => void
  setExportOpen: (open: boolean) => void
  setDesignMode: (mode: DesignMode) => void
  setDevice: (device: Device) => void
  setTheme: (theme: Theme) => void
  setPreviewVariable: (key: string, value: string) => void
  setCanvasZoom: (zoom: 'fit' | number) => void
  setCanvasFit: (fit: number) => void
  markSaved: () => void
  clearFlash: () => void
}

export type EditorState = DocState & UiState & Actions

/**
 * Undo grouping. Typing "Hello" fires five updates; we want one undo step, not five.
 * Actions that edit a text field pass a group key (e.g. `props:<blockId>`). Consecutive updates
 * with the same key, less than HISTORY_GROUP_MS apart, merge into one step. Structural actions
 * (add, move, delete) have no key and always get their own step.
 */
const HISTORY_GROUP_MS = 1000
let pendingGroup: string | null = null

export const useEditorStore = create<EditorState>()(
  temporal(
    immer((set, get) => {
      /** Run `fn` against the active template's draft, and mark it dirty. */
      const editActive = (fn: (t: EditorTemplate) => void, group: string | null = null) => {
        pendingGroup = group
        set((s) => {
          const t = s.templates.find((x) => x.id === s.activeId)
          if (!t) return
          fn(t)
          if (!s.dirtyIds.includes(t.id)) s.dirtyIds.push(t.id)
        })
        pendingGroup = null
      }

      const activeBlocks = (): Block[] =>
        get().templates.find((t) => t.id === get().activeId)?.blocks ?? []

      return {
        templates: [],
        activeId: null,
        selectedBlockId: null,
        dirtyIds: [],
        importIssues: [],
        lastSavedAt: null,
        flashBlockId: null,
        step: 'design',
        exportOpen: false,
        designMode: 'visual',
        device: 'desktop',
        theme: 'light',
        previewVariables: { firstName: 'Ayush' },
        canvasZoom: 'fit',
        canvasFit: 1,

        // ---------- templates ----------
        setTemplates: (templates, issues = []) =>
          set((s) => {
            s.templates = templates
            s.importIssues = issues
            if (!templates.some((t) => t.id === s.activeId)) s.activeId = templates[0]?.id ?? null
            s.selectedBlockId = null
          }),

        importTemplates: (incoming, issues) =>
          set((s) => {
            // Same _id as an existing template replaces it; new ids are added to the top.
            for (const t of incoming) {
              const i = s.templates.findIndex((x) => x.id === t.id)
              if (i === -1) s.templates.unshift(t)
              else s.templates[i] = t
            }
            s.importIssues = issues
            if (incoming[0]) s.activeId = incoming[0].id
            s.selectedBlockId = null
          }),

        selectTemplate: (id) =>
          set((s) => {
            s.activeId = id
            s.selectedBlockId = null
          }),

        createTemplate: (input) => {
          const t = createTemplate(input)
          set((s) => {
            s.templates.unshift(t)
            s.activeId = t.id
            s.selectedBlockId = null
            s.dirtyIds.push(t.id)
          })
          return t.id
        },

        updateMeta: (patch) =>
          editActive((t) => void Object.assign(t.meta, patch), `meta:${Object.keys(patch).join()}`),
        updateMetadata: (patch) =>
          editActive(
            (t) => void Object.assign(t.meta.metadata, patch),
            `metadata:${Object.keys(patch).join()}`,
          ),
        setStyles: (css) => editActive((t) => void (t.styles = css), 'styles'),
        setBlocks: (blocks) => editActive((t) => void (t.blocks = blocks), 'html'),

        restoreVersion: (id, from) =>
          set((s) => {
            const t = s.templates.find((x) => x.id === id)
            if (!t) return
            // Content and descriptive fields come from the old version; identity, the version
            // counter and creation dates stay, so saving afterwards makes a new version.
            t.blocks = from.blocks
            t.styles = from.styles
            t.meta.name = from.meta.name
            t.meta.description = from.meta.description
            t.meta.status = from.meta.status
            t.meta.metadata.category = from.meta.metadata.category
            t.meta.metadata.tags = from.meta.metadata.tags
            if (!s.dirtyIds.includes(id)) s.dirtyIds.push(id)
            s.activeId = id
            s.selectedBlockId = null
          }),

        commitSave: () =>
          set((s) => {
            const now = mongoNow()
            for (const t of s.templates) {
              if (!s.dirtyIds.includes(t.id)) continue
              t.meta.version = { $numberLong: String(Number(t.meta.version.$numberLong) + 1) }
              t.meta.updatedAt = now
              t.meta.metadata.updatedAt = now
            }
            s.dirtyIds = []
          }),

        // ---------- blocks ----------
        addBlock: (type, index) => {
          const block = createBlock(type)
          let added = false
          editActive((t) => {
            const at =
              index === undefined ? t.blocks.length : Math.max(0, Math.min(index, t.blocks.length))
            t.blocks.splice(at, 0, block)
            added = true
          })
          if (!added) return null
          set((s) => {
            s.selectedBlockId = block.id
            s.flashBlockId = block.id
          })
          return block.id
        },

        moveBlock: (from, to) =>
          editActive((t) => {
            if (
              from === to ||
              from < 0 ||
              to < 0 ||
              from >= t.blocks.length ||
              to >= t.blocks.length
            )
              return
            const [moved] = t.blocks.splice(from, 1)
            if (moved) t.blocks.splice(to, 0, moved)
          }),

        duplicateBlock: (id) => {
          const blocks = activeBlocks()
          const i = blocks.findIndex((b) => b.id === id)
          const source = blocks[i]
          if (!source) return
          const copy = cloneBlock(source)
          editActive((t) => void t.blocks.splice(i + 1, 0, copy))
          set((s) => {
            s.selectedBlockId = copy.id
            s.flashBlockId = copy.id
          })
        },

        removeBlock: (id) => {
          const blocks = activeBlocks()
          const i = blocks.findIndex((b) => b.id === id)
          if (i === -1) return
          editActive((t) => void t.blocks.splice(i, 1))
          set((s) => {
            // Keep keyboard users in place: select the block that took its spot.
            if (s.selectedBlockId === id)
              s.selectedBlockId = (blocks[i + 1] ?? blocks[i - 1])?.id ?? null
          })
        },

        updateBlockProps: (id, type, patch) =>
          editActive(
            (t) => {
              const block = t.blocks.find((b) => b.id === id)
              if (block && block.type === type) Object.assign(block.props, patch)
            },
            `props:${id}:${Object.keys(patch).join()}`,
          ),

        selectBlock: (id) => set((s) => void (s.selectedBlockId = id)),

        selectAdjacentBlock: (direction) => {
          const blocks = activeBlocks()
          if (blocks.length === 0) return
          const i = blocks.findIndex((b) => b.id === get().selectedBlockId)
          const next = i === -1 ? (direction === 1 ? 0 : blocks.length - 1) : i + direction
          const target = blocks[Math.max(0, Math.min(next, blocks.length - 1))]
          if (target) set((s) => void (s.selectedBlockId = target.id))
        },

        moveSelectedBlock: (direction) => {
          const blocks = activeBlocks()
          const i = blocks.findIndex((b) => b.id === get().selectedBlockId)
          if (i === -1) return
          get().moveBlock(i, i + direction)
          set((s) => void (s.flashBlockId = s.selectedBlockId))
        },

        // ---------- ui ----------
        setStep: (step) => set((s) => void (s.step = step)),
        setExportOpen: (open) => set((s) => void (s.exportOpen = open)),
        setDesignMode: (mode) => set((s) => void (s.designMode = mode)),
        setDevice: (device) => set((s) => void (s.device = device)),
        setTheme: (theme) => set((s) => void (s.theme = theme)),
        setPreviewVariable: (key, value) => set((s) => void (s.previewVariables[key] = value)),
        setCanvasZoom: (zoom) => set((s) => void (s.canvasZoom = zoom)),
        setCanvasFit: (fit) => set((s) => void (s.canvasFit = fit)),
        markSaved: () => set((s) => void (s.lastSavedAt = Date.now())),
        clearFlash: () => set((s) => void (s.flashBlockId = null)),
      }
    }),
    {
      // Only document state goes into history; selection, theme etc. are not "undoable".
      partialize: (s): DocState => ({ templates: s.templates }),
      // Immer keeps the same array reference when nothing changed, so this skips no-op entries.
      equality: (a, b) => a.templates === b.templates,
      limit: 100,
      // Merge consecutive same-field edits into one undo step (see HISTORY_GROUP_MS).
      handleSet: (handleSet) => {
        let lastGroup: string | null = null
        let lastAt = 0
        return ((...args: Parameters<typeof handleSet>) => {
          const now = Date.now()
          const merge =
            pendingGroup !== null && pendingGroup === lastGroup && now - lastAt < HISTORY_GROUP_MS
          if (!merge) handleSet(...args)
          lastGroup = pendingGroup
          lastAt = now
        }) as typeof handleSet
      },
    },
  ),
)

type HistoryState = ReturnType<typeof useEditorStore.temporal.getState>

/** Undo/redo state for components, e.g. `useHistory(h => h.pastStates.length > 0)`. */
export function useHistory<T>(selector: (h: HistoryState) => T): T {
  return useStore(useEditorStore.temporal, selector)
}

export const undo = () => useEditorStore.temporal.getState().undo()
export const redo = () => useEditorStore.temporal.getState().redo()

// ---------- selectors ----------
export const selectActiveTemplate = (s: EditorState): EditorTemplate | undefined =>
  s.templates.find((t) => t.id === s.activeId)

export const selectSelectedBlock = (s: EditorState): Block | undefined =>
  selectActiveTemplate(s)?.blocks.find((b) => b.id === s.selectedBlockId)
