/**
 * Conversion between the file's `{ type, text }` blocks and the editor's typed blocks,
 * plus default content for freshly added blocks.
 *
 * Encoding rules (also documented in the README):
 *  - button: "Label|URL"   -> split on the LAST "|" so a label may contain a pipe
 *  - image:  "URL" or "URL|alt text" -> the file has no alt field, so we borrow the
 *            button convention; images without alt text export exactly as they came in
 *  - paragraph newlines are kept as "\n" in text and rendered as <br>
 */
import { nanoid } from 'nanoid'
import type { RawBlock } from './schema'
import { assertNever, type Block, type BlockType, type KnownBlockType, type PropsOf } from './types'

export const newBlockId = (): string => `blk_${nanoid(10)}`

function splitLast(text: string, sep: string): [string, string | undefined] {
  const i = text.lastIndexOf(sep)
  return i === -1 ? [text, undefined] : [text.slice(0, i), text.slice(i + sep.length)]
}

/** Raw file block -> typed editor block. Never throws: unknown types are preserved. */
export function rawToBlock(raw: RawBlock, id: string = newBlockId()): Block {
  const { text } = raw
  switch (raw.type) {
    case 'header':
    case 'paragraph':
    case 'column':
      return { id, type: raw.type, props: { text } }
    case 'image': {
      // Only treat "|" as an alt separator when the part before it still looks like a URL.
      const [src, alt] = splitLast(text, '|')
      return alt !== undefined && /^(https?:|data:|\/)/.test(src)
        ? { id, type: 'image', props: { src, alt } }
        : { id, type: 'image', props: { src: text, alt: '' } }
    }
    case 'button': {
      const [label, url] = splitLast(text, '|')
      return { id, type: 'button', props: { label, url: url ?? '' } }
    }
    case 'divider':
      return { id, type: 'divider', props: {} }
    case 'rawHtml':
      return { id, type: 'rawHtml', props: { html: text } }
    default:
      return { id, type: 'unknown', props: { originalType: raw.type, text } }
  }
}

/** Typed editor block -> raw file block. The inverse of rawToBlock. */
export function blockToRaw(block: Block): RawBlock {
  switch (block.type) {
    case 'header':
    case 'paragraph':
    case 'column':
      return { text: block.props.text, type: block.type }
    case 'image':
      return {
        text: block.props.alt ? `${block.props.src}|${block.props.alt}` : block.props.src,
        type: 'image',
      }
    case 'button':
      return { text: `${block.props.label}|${block.props.url}`, type: 'button' }
    case 'divider':
      return { text: '', type: 'divider' }
    case 'rawHtml':
      return { text: block.props.html, type: 'rawHtml' }
    case 'unknown':
      return { text: block.props.text, type: block.props.originalType }
    default:
      return assertNever(block)
  }
}

/** Default props for a block dragged in from the palette. */
const DEFAULT_PROPS: { [T in KnownBlockType]: PropsOf<T> } = {
  header: { text: 'Your headline here' },
  paragraph: { text: 'Write something your readers will enjoy.' },
  image: { src: 'https://placehold.co/600x300/EFEDE8/8A8780?text=Your+image', alt: '' },
  button: { label: 'Learn more', url: 'https://example.com' },
  divider: {},
  column: { text: 'Column content' },
  rawHtml: { html: '<div class="footer">Custom HTML</div>' },
}

export function createBlock<T extends KnownBlockType>(type: T): Extract<Block, { type: T }> {
  // structuredClone so two new blocks never share a props object
  return { id: newBlockId(), type, props: structuredClone(DEFAULT_PROPS[type]) } as Extract<
    Block,
    { type: T }
  >
}

/** Copy of a block with a fresh id (for "duplicate"). */
export function cloneBlock(block: Block): Block {
  return { ...structuredClone(block), id: newBlockId() }
}

export const BLOCK_LABELS: Record<BlockType, string> = {
  header: 'Header',
  paragraph: 'Paragraph',
  image: 'Image',
  button: 'Button',
  divider: 'Divider',
  column: 'Column',
  rawHtml: 'Raw HTML',
  unknown: 'Unsupported',
}
