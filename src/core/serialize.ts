/**
 * Export: EditorTemplate -> the original JSON structure.
 *
 * The output keeps the original key order (so a diff against the source file shows only real
 * changes), keeps fields we never touch, and on save bumps `version` and `updatedAt` in the
 * same MongoDB extended-JSON format the source service uses.
 */
import { blockToRaw } from './blocks'
import { mongoNow, type RawTemplate } from './schema'
import type { EditorTemplate } from './types'

export interface SerializeOptions {
  /** true when saving/exporting edits: bumps version, sets updatedAt. false for pure round-trips. */
  touch?: boolean
}

export function serializeTemplate(
  t: EditorTemplate,
  { touch = false }: SerializeOptions = {},
): RawTemplate {
  const fresh: Record<string, unknown> = {
    ...t.meta,
    blocks: t.blocks.map(blockToRaw),
    styles: t.styles,
  }

  if (touch) {
    const now = mongoNow()
    fresh.version = { $numberLong: String(Number(t.meta.version.$numberLong) + 1) }
    fresh.updatedAt = now
    fresh.metadata = { ...t.meta.metadata, updatedAt: now }
  }

  // Rebuild in the original key order, then append any keys that are new.
  const ordered: Record<string, unknown> = {}
  for (const key of t.keyOrder) if (key in fresh) ordered[key] = fresh[key]
  for (const key of Object.keys(fresh)) if (!(key in ordered)) ordered[key] = fresh[key]
  return ordered as RawTemplate
}

export function serializeTemplates(list: EditorTemplate[], options?: SerializeOptions): string {
  return JSON.stringify(
    list.map((t) => serializeTemplate(t, options)),
    null,
    2,
  )
}
