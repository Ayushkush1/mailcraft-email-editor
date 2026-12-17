/**
 * User-level actions that combine a store change with feedback (toasts). Components call these
 * instead of the raw store actions when the user should be told what happened.
 */
import { toast } from 'sonner'
import { serializeTemplate } from '../core/serialize'
import type { KnownBlockType } from '../core/types'
import { downloadText, slugify } from '../lib/download'
import { selectActiveTemplate, undo, useEditorStore } from '../store/editorStore'
import { BLOCK_META } from './blocks/blockMeta'

const store = () => useEditorStore.getState()

/** Delete a block, with an Undo button in the toast (calm: nothing is ever lost by accident). */
export function deleteBlockWithUndo(id: string): void {
  const block = selectActiveTemplate(store())?.blocks.find((b) => b.id === id)
  if (!block) return
  store().removeBlock(id)
  toast(`${BLOCK_META[block.type].label} deleted`, {
    action: { label: 'Undo', onClick: () => undo() },
  })
}

/** Click-to-add from the palette: insert below the selected block, or at the end. */
export function addBlockNearSelection(type: KnownBlockType): void {
  const s = store()
  const blocks = selectActiveTemplate(s)?.blocks ?? []
  const i = blocks.findIndex((b) => b.id === s.selectedBlockId)
  s.addBlock(type, i === -1 ? blocks.length : i + 1)
}

/** ⌘S: commit a new version of every edited template. */
export function saveVersion(): void {
  const s = store()
  const count = s.dirtyIds.length
  if (count === 0) {
    toast('Everything is already saved')
    return
  }
  s.commitSave()
  const active = selectActiveTemplate(store())
  toast.success(
    count === 1 && active
      ? `Saved ${active.meta.name} as version ${active.meta.version.$numberLong}`
      : `Saved ${count} templates`,
  )
}

/** Download the active template, or all templates, in the original JSON format. */
export function exportJson(scope: 'active' | 'all'): void {
  if (store().dirtyIds.length > 0) store().commitSave() // export = save + download
  const s = store()
  const active = selectActiveTemplate(s)
  const list = scope === 'all' ? s.templates : active ? [active] : []
  if (list.length === 0) return
  // The supplied file is an array of templates, so we always export an array (even of one).
  const json = JSON.stringify(
    list.map((t) => serializeTemplate(t)),
    null,
    2,
  )
  const name =
    scope === 'all' ? 'user_templates.json' : `${slugify(active?.meta.name ?? 'template')}.json`
  downloadText(name, json)
  toast.success(
    scope === 'all' ? `Exported ${list.length} templates` : `Exported ${active?.meta.name}`,
    {
      description: name,
    },
  )
}
