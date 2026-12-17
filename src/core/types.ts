/**
 * Editor-side types.
 *
 * The JSON file stores every block as a flat `{ type, text }` pair (see schema.ts for that
 * "raw" shape). Inside the app we work with a discriminated union instead: each block has a
 * `type` tag and typed `props`, so TypeScript narrows `block.props` automatically inside a
 * `switch (block.type)`. That makes impossible states (an image with a `label`) unrepresentable.
 */
import type { TemplateMeta } from './schema'

export type { TemplateMeta }

/** Every block type the editor understands. `unknown` keeps foreign blocks so export is lossless. */
export const BLOCK_TYPES = [
  'header',
  'paragraph',
  'image',
  'button',
  'divider',
  'column',
  'rawHtml',
] as const

export type KnownBlockType = (typeof BLOCK_TYPES)[number]

type BlockOf<T extends string, P> = { id: string; type: T; props: P }

export type HeaderBlock = BlockOf<'header', { text: string }>
export type ParagraphBlock = BlockOf<'paragraph', { text: string }>
export type ImageBlock = BlockOf<'image', { src: string; alt: string }>
export type ButtonBlock = BlockOf<'button', { label: string; url: string }>
export type DividerBlock = BlockOf<'divider', Record<string, never>>
export type ColumnBlock = BlockOf<'column', { text: string }>
export type RawHtmlBlock = BlockOf<'rawHtml', { html: string }>
/** A block whose `type` we don't recognise. Rendered as a placeholder, exported unchanged. */
export type UnknownBlock = BlockOf<'unknown', { originalType: string; text: string }>

export type Block =
  | HeaderBlock
  | ParagraphBlock
  | ImageBlock
  | ButtonBlock
  | DividerBlock
  | ColumnBlock
  | RawHtmlBlock
  | UnknownBlock

export type BlockType = Block['type']

/** Look up the props type for a given block type, e.g. `PropsOf<'button'>`. */
export type PropsOf<T extends BlockType> = Extract<Block, { type: T }>['props']

/** The template as the editor holds it in state. */
export interface EditorTemplate {
  /** Same as meta._id; duplicated at the top for convenient keying. */
  id: string
  /** Everything except blocks/styles: _id, name, metadata, dates and unknown keys (kept for export). */
  meta: TemplateMeta
  blocks: Block[]
  styles: string
  /** Key order of the original JSON object, so the exported file diffs cleanly. */
  keyOrder: string[]
}

export type IssueSeverity = 'error' | 'warning'

/** A problem found while importing. Errors skip the template; warnings are auto-repaired. */
export interface ImportIssue {
  severity: IssueSeverity
  /** Position of the template in the imported array. */
  index: number
  templateName?: string
  /** Dot path inside the template, e.g. `blocks.3.text`. */
  path: string
  message: string
}

export interface ImportResult {
  templates: EditorTemplate[]
  issues: ImportIssue[]
}

/** Compile-time guard: fails to type-check if a switch forgets a block type. */
export function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${JSON.stringify(value)}`)
}
