/** Display info for each block type: icon, palette hint. Shared by palette, canvas and inspector. */
import {
  Code2,
  Columns2,
  Heading1,
  HelpCircle,
  Image,
  Minus,
  MousePointerClick,
  Pilcrow,
  type LucideIcon,
} from 'lucide-react'
import { BLOCK_LABELS } from '../../core/blocks'
import { richTextToPlain } from '../../core/richText'
import type { Block, BlockType, KnownBlockType } from '../../core/types'

export interface BlockMeta {
  label: string
  icon: LucideIcon
  hint: string
}

export const BLOCK_META: Record<BlockType, BlockMeta> = {
  header: { label: BLOCK_LABELS.header, icon: Heading1, hint: 'Big, bold headline' },
  paragraph: { label: BLOCK_LABELS.paragraph, icon: Pilcrow, hint: 'Body text' },
  image: { label: BLOCK_LABELS.image, icon: Image, hint: 'Picture from a URL' },
  button: { label: BLOCK_LABELS.button, icon: MousePointerClick, hint: 'Call to action link' },
  divider: { label: BLOCK_LABELS.divider, icon: Minus, hint: 'Thin separator line' },
  column: { label: BLOCK_LABELS.column, icon: Columns2, hint: 'Side-by-side content' },
  rawHtml: { label: BLOCK_LABELS.rawHtml, icon: Code2, hint: 'Your own markup' },
  unknown: { label: BLOCK_LABELS.unknown, icon: HelpCircle, hint: 'Kept as-is on export' },
}

/** Palette order. */
export const PALETTE: KnownBlockType[] = [
  'header',
  'paragraph',
  'image',
  'button',
  'divider',
  'column',
  'rawHtml',
]

/** One-line summary of a block's content, for drag overlays and screen-reader announcements. */
export function blockSummary(block: Block): string {
  switch (block.type) {
    case 'header':
      return block.props.text
    case 'paragraph':
    case 'column':
      return richTextToPlain(block.props.text)
    case 'image':
      return block.props.alt || block.props.src
    case 'button':
      return block.props.label
    case 'divider':
      return ''
    case 'rawHtml':
      return block.props.html
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    case 'unknown':
      return block.props.originalType
  }
}
