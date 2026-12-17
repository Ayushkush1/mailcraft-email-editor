/**
 * User-level actions that combine a store change with feedback (toasts). Components call these
 * instead of raw store actions when the user should be told what happened.
 */
import { toast } from 'sonner'
import { parseTemplatesJson } from '../core/parse'
import { renderEmailForSending } from '../core/emailHtml'
import { serializeTemplate } from '../core/serialize'
import type { KnownBlockType } from '../core/types'
import { downloadText, slugify } from '../lib/download'
import { selectActiveTemplate, undo, useEditorStore } from '../store/editorStore'
import { BLOCK_META } from './blocks/blockMeta'

const store = () => useEditorStore.getState()

/** Delete a block, with Undo in the toast: nothing is ever lost by accident. */
export function deleteBlockWithUndo(id: string): void {
  const block = selectActiveTemplate(store())?.blocks.find((b) => b.id === id)
  if (!block) return
  store().removeBlock(id)
  toast(`${BLOCK_META[block.type].label} removed`, {
    action: { label: 'Undo', onClick: () => undo() },
  })
}

/** Insert a block at an index, or below the selected block, or at the end. */
export function insertBlock(type: KnownBlockType, index?: number): void {
  const s = store()
  const blocks = selectActiveTemplate(s)?.blocks ?? []
  if (index !== undefined) {
    s.addBlock(type, index)
    return
  }
  const i = blocks.findIndex((b) => b.id === s.selectedBlockId)
  s.addBlock(type, i === -1 ? blocks.length : i + 1)
}

/** ⌘S: commit a new version of every edited template. */
export function saveVersion(): void {
  const s = store()
  const count = s.dirtyIds.length
  if (count === 0) {
    toast('Everything is saved')
    return
  }
  s.commitSave()
  const active = selectActiveTemplate(store())
  toast.success(
    count === 1 && active
      ? `Saved version ${active.meta.version.$numberLong} of ${active.meta.name}`
      : `Saved ${count} templates`,
  )
}

/** Download the active template, or all templates, in the original JSON format. */
export function exportJson(scope: 'active' | 'all'): void {
  if (store().dirtyIds.length > 0) store().commitSave() // exporting saves a version first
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
    scope === 'all' ? `Downloaded ${list.length} templates` : `Downloaded ${active?.meta.name}`,
    { description: name },
  )
}

/**
 * Email-ready HTML (table layout, inlined CSS) for pasting into an email platform.
 * Placeholders like {{firstName}} are left in place: the platform fills them per reader.
 */
function emailHtml(): { html: string; name: string } | null {
  const t = selectActiveTemplate(store())
  if (!t) return null
  return {
    html: renderEmailForSending(t.blocks, t.styles, { title: t.meta.name }),
    name: t.meta.name,
  }
}

export async function copyEmailHtml(): Promise<void> {
  const out = emailHtml()
  if (!out) return
  try {
    await navigator.clipboard.writeText(out.html)
    toast.success('Email HTML copied', {
      description: `${Math.round(out.html.length / 1024)} KB, styles inlined for email apps`,
    })
  } catch {
    downloadEmailHtml()
  }
}

export function downloadEmailHtml(): void {
  const out = emailHtml()
  if (!out) return
  const file = `${slugify(out.name)}.html`
  downloadText(file, out.html, 'text/html')
  toast.success('Downloaded email HTML', { description: file })
}

/** Read a JSON file the user picked and merge its templates in. */
export async function importFromFile(file: File): Promise<void> {
  const { templates, issues } = parseTemplatesJson(await file.text())
  const errors = issues.filter((i) => i.severity === 'error')
  const fixed = issues.length - errors.length
  if (templates.length === 0) {
    toast.error('No templates found in that file', {
      description: errors[0]?.message ?? 'Check that it is a template export.',
    })
    return
  }
  store().importTemplates(templates, issues)
  store().setStep('design')
  const notes = [
    errors.length > 0 && `${errors.length} skipped`,
    fixed > 0 && `${fixed} small problems fixed`,
  ].filter(Boolean)
  toast.success(
    `Added ${templates.length} ${templates.length === 1 ? 'template' : 'templates'}`,
    notes.length ? { description: notes.join(', ') } : undefined,
  )
}

/** Open the browser's file picker for a JSON import. */
export function pickImportFile(): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'application/json,.json'
  input.onchange = () => {
    const file = input.files?.[0]
    if (file) void importFromFile(file)
  }
  input.click()
}
