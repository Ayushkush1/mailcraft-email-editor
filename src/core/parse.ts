/**
 * Import: untrusted JSON -> EditorTemplate[] + a list of issues.
 *
 * Policy (the brief asks to "handle malformed or incomplete JSON gracefully"):
 *  - Invalid JSON text or a non-array/non-object root -> one error, nothing loaded.
 *  - Each template is validated on its own, so one bad template never blocks the others.
 *  - Missing/invalid fields are repaired with defaults and reported as warnings.
 *  - A template that isn't an object at all is skipped with an error.
 *  - A bad block is repaired if possible (text -> ""), otherwise dropped with a warning.
 */
import type { z } from 'zod'
import { rawToBlock } from './blocks'
import { LenientTemplateSchema, RawBlockSchema, TemplateSchema, type RawTemplate } from './schema'
import type { Block, EditorTemplate, ImportIssue, ImportResult, TemplateMeta } from './types'

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024

/** Keys that could pollute Object.prototype if copied around carelessly. */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/** Entry point for file import / paste: handles size, JSON syntax and root shape. */
export function parseTemplatesJson(text: string): ImportResult {
  if (text.length > MAX_IMPORT_BYTES) {
    return fail('File is larger than 5 MB.')
  }
  let data: unknown
  try {
    // The reviver drops prototype-polluting keys at every depth.
    data = JSON.parse(text, (key, value: unknown) => (FORBIDDEN_KEYS.has(key) ? undefined : value))
  } catch (err) {
    return fail(`Not valid JSON: ${err instanceof Error ? err.message : String(err)}`)
  }
  return parseTemplates(data)
}

/** Accepts an array of templates, a single template, or `{ templates: [...] }`. */
export function parseTemplates(data: unknown): ImportResult {
  const list = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.templates)
      ? data.templates
      : isRecord(data)
        ? [data]
        : null

  if (!list) return fail('Expected an array of templates or a single template object.')

  const templates: EditorTemplate[] = []
  const issues: ImportIssue[] = []
  list.forEach((item, index) => {
    const result = parseOneTemplate(item, index)
    issues.push(...result.issues)
    if (result.template) templates.push(result.template)
  })
  return { templates, issues }
}

export function parseOneTemplate(
  input: unknown,
  index: number,
): { template?: EditorTemplate; issues: ImportIssue[] } {
  const name = isRecord(input) && typeof input.name === 'string' ? input.name : undefined
  const issue = (severity: ImportIssue['severity'], path: string, message: string): ImportIssue =>
    name === undefined
      ? { severity, index, path, message }
      : { severity, index, templateName: name, path, message }

  if (!isRecord(input)) {
    return { issues: [issue('error', '', 'Template is not an object, skipped.')] }
  }

  // 1. Strict pass: anything it complains about becomes a warning for the user.
  const strict = TemplateSchema.safeParse(input)
  if (strict.success) {
    return { template: toEditorTemplate(strict.data, Object.keys(input)), issues: [] }
  }
  const issues = strict.error.issues
    .filter((i) => i.path[0] !== 'blocks') // block issues are reported per block below
    .map((i) => issue('warning', formatPath(i.path), `${i.message}; used a default value.`))

  // 2. Lenient pass: same shape, every field falls back to a default.
  const lenient = LenientTemplateSchema.safeParse(input)
  if (!lenient.success) {
    return { issues: [issue('error', '', 'Template could not be repaired, skipped.')] }
  }

  // 3. Repair blocks one by one.
  const rawBlocks: unknown[] = lenient.data.blocks
  if (!Array.isArray(input.blocks)) {
    issues.push(issue('warning', 'blocks', 'Missing or not an array; started with no blocks.'))
  }
  const blocks: RawTemplate['blocks'] = []
  rawBlocks.forEach((b, i) => {
    const ok = RawBlockSchema.safeParse(b)
    if (ok.success) return void blocks.push(ok.data)
    if (isRecord(b) && typeof b.type === 'string' && b.type) {
      blocks.push({ ...b, type: b.type, text: typeof b.text === 'string' ? b.text : '' })
      issues.push(issue('warning', `blocks.${i}.text`, 'Missing or not text; set to empty.'))
    } else {
      issues.push(issue('warning', `blocks.${i}`, 'Block has no valid type; removed.'))
    }
  })

  const repaired: RawTemplate = { ...lenient.data, blocks }
  return { template: toEditorTemplate(repaired, Object.keys(input)), issues }
}

function toEditorTemplate(raw: RawTemplate, keyOrder: string[]): EditorTemplate {
  const { blocks, styles, ...meta } = raw
  const editorBlocks: Block[] = blocks.map((b) => rawToBlock(b))
  return { id: raw._id, meta: meta as TemplateMeta, blocks: editorBlocks, styles, keyOrder }
}

function formatPath(path: z.core.$ZodIssue['path']): string {
  return path.map(String).join('.') || '(root)'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail(message: string): ImportResult {
  return { templates: [], issues: [{ severity: 'error', index: -1, path: '', message }] }
}
