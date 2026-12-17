/**
 * Inline rich text for paragraph and column blocks: bold, italic, underline and links.
 *
 * Storage: the block's `text` stays a string, as the JSON schema requires.
 *  - Plain text (no formatting) is stored exactly as before, so existing templates export
 *    byte-for-byte unchanged.
 *  - Formatted text is stored as a small, allow-listed piece of inline HTML,
 *    e.g. "Save <b>50%</b> today", with line breaks still as "\n".
 *
 * Safety: only the tags below survive (no attributes except a sanitized `href`). This is the
 * same DOMPurify used for Raw HTML, with a much stricter allow-list.
 */
import DOMPurify from 'dompurify'
import { escapeHtml, safeUrl } from './sanitize'

const INLINE_TAGS = ['b', 'strong', 'i', 'em', 'u', 'a', 'br']
const RICH_RE = /<\/?(b|strong|i|em|u|a)(\s[^>]*)?>/i

/** Does this text contain inline formatting (as opposed to plain text)? */
export function isRichText(text: string): boolean {
  return RICH_RE.test(text)
}

/** Keep only inline formatting; links get a safe href and open in a new tab. */
export function sanitizeInline(html: string): string {
  const clean = DOMPurify.sanitize(html, { ALLOWED_TAGS: INLINE_TAGS, ALLOWED_ATTR: ['href'] })
  // Normalise to the short tags and make every link safe.
  const doc = new DOMParser().parseFromString(`<body>${clean}</body>`, 'text/html')
  doc.body.querySelectorAll('strong').forEach((el) => rename(el, 'b'))
  doc.body.querySelectorAll('em').forEach((el) => rename(el, 'i'))
  doc.body.querySelectorAll('a').forEach((a) => {
    a.setAttribute('href', safeUrl(a.getAttribute('href') ?? ''))
    a.removeAttribute('target')
    a.removeAttribute('rel')
  })
  return doc.body.innerHTML
}

function rename(el: Element, tag: string): void {
  const next = el.ownerDocument.createElement(tag)
  while (el.firstChild) next.appendChild(el.firstChild)
  el.replaceWith(next)
}

/**
 * Stored text -> HTML for rendering. `variables` fill {{placeholders}} (values escaped);
 * `placeholder` lets the canvas draw them as pills instead.
 */
export function richTextToHtml(
  text: string,
  options: { variables?: Record<string, string>; placeholder?: (key: string) => string } = {},
): string {
  const html = isRichText(text) ? sanitizeInline(text) : escapeHtml(text)
  return html
    .replace(/\{\{\s*([a-zA-Z_][\w.]*)\s*\}\}/g, (match, key: string) => {
      if (options.placeholder) return options.placeholder(key)
      const value = options.variables?.[key]
      return value === undefined ? match : escapeHtml(value)
    })
    .replace(/\n/g, '<br>')
}

/**
 * Edited HTML (from the canvas or the code editor) -> stored text.
 * Line breaks become "\n"; if no formatting is left, the result is plain text again.
 */
export function htmlToRichText(html: string): string {
  // contentEditable can produce <div>/<p> per line; treat those boundaries as line breaks.
  const normalised = html
    .replace(/<(div|p)[^>]*>\s*<br\s*\/?>\s*<\/\1>/gi, '\n')
    .replace(/<\/(div|p)>\s*<(div|p)[^>]*>/gi, '\n')
    .replace(/<\/?(div|p)[^>]*>/gi, '')
  const clean = sanitizeInline(normalised).replace(/<br\s*\/?>/gi, '\n')
  if (!isRichText(clean)) {
    // No formatting left: store plain text (decode entities like &amp;).
    return (
      new DOMParser().parseFromString(`<body>${clean}</body>`, 'text/html').body.textContent ?? ''
    ).replace(/\u00a0/g, ' ')
  }
  return clean.replace(/&nbsp;/g, ' ')
}

/** Plain-text version of possibly formatted text (for summaries and checks). */
export function richTextToPlain(text: string): string {
  if (!isRichText(text)) return text
  return new DOMParser().parseFromString(`<body>${text}</body>`, 'text/html').body.textContent ?? ''
}
