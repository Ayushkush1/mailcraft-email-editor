/**
 * Code mode -> blocks: the reverse direction of render.ts.
 *
 * The user edits the HTML of the email body. We parse it with the browser's own DOMParser
 * (never regex) and map each top-level element back to a block:
 *   1. If it has our `data-block` marker, trust it.
 *   2. Otherwise guess by tag/class (h1-h6, p, img, a.button, hr/.divider, table.columns).
 *   3. Anything else becomes a rawHtml block, so no markup is ever lost.
 *
 * Block ids are reused by position when the type matches, so the canvas selection and
 * React keys stay stable while the user types.
 */
import { newBlockId } from './blocks'
import { htmlToRichText } from './richText'
import type { Block } from './types'

export interface HtmlParseResult {
  blocks: Block[]
  /** Top-level elements that matched no block type and were kept as rawHtml. */
  unmatched: number
}

export function htmlToBlocks(html: string, previous: Block[] = []): Block[] {
  return parseHtmlBlocks(html, previous).blocks
}

export function parseHtmlBlocks(html: string, previous: Block[] = []): HtmlParseResult {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const parsed: Omit<Block, 'id'>[] = []
  let unmatched = 0

  for (const node of Array.from(doc.body.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim()
      if (text) parsed.push({ type: 'paragraph', props: { text } })
      continue
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue // comments etc.
    const el = node as Element
    const blocks = elementToBlocks(el)
    if (
      blocks.length === 1 &&
      blocks[0]?.type === 'rawHtml' &&
      el.getAttribute('data-block') !== 'rawHtml'
    ) {
      unmatched++
    }
    parsed.push(...blocks)
  }

  const blocks = parsed.map((b, i) => {
    const prev = previous[i]
    return { ...b, id: prev && prev.type === b.type ? prev.id : newBlockId() } as Block
  })
  return { blocks, unmatched }
}

function elementToBlocks(el: Element): Omit<Block, 'id'>[] {
  const marker = el.getAttribute('data-block')
  const tag = el.tagName.toLowerCase()

  if (marker === 'rawHtml') return [{ type: 'rawHtml', props: { html: el.innerHTML.trim() } }]
  if (marker === 'unknown') {
    const originalType = el.getAttribute('data-type') ?? 'unknown'
    return [{ type: 'unknown', props: { originalType, text: readText(el) } }]
  }

  if (marker === 'header' || /^h[1-6]$/.test(tag)) {
    return [{ type: 'header', props: { text: readText(el) } }]
  }
  if (marker === 'paragraph' || tag === 'p') {
    return [{ type: 'paragraph', props: { text: htmlToRichText(el.innerHTML) } }]
  }
  if (marker === 'image' || tag === 'img') {
    return [
      {
        type: 'image',
        props: { src: el.getAttribute('src') ?? '', alt: el.getAttribute('alt') ?? '' },
      },
    ]
  }
  const link = tag === 'a' ? el : el.querySelector(':scope > a.button')
  if (marker === 'button' || (tag === 'a' && el.classList.contains('button'))) {
    return [
      {
        type: 'button',
        props: {
          label: link ? readText(link) : readText(el),
          url: link?.getAttribute('href') ?? '',
        },
      },
    ]
  }
  if (marker === 'divider' || tag === 'hr' || el.classList.contains('divider')) {
    return [{ type: 'divider', props: {} }]
  }
  if (tag === 'table' && el.classList.contains('columns')) {
    const cells = Array.from(el.querySelectorAll('td.column, td[data-block="column"]'))
    if (cells.length > 0) {
      return cells.map((td) => ({ type: 'column', props: { text: htmlToRichText(td.innerHTML) } }))
    }
  }
  // Not something we recognise: keep it verbatim.
  return [{ type: 'rawHtml', props: { html: el.outerHTML } }]
}

/** Text content with <br> turned back into "\n" (the inverse of render's newline handling). */
function readText(el: Element): string {
  const clone = el.cloneNode(true) as Element
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'))
  return (clone.textContent ?? '').replace(/[ \t]+\n/g, '\n').trim()
}
