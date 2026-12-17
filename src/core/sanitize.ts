/**
 * Safety layer for user-provided HTML (rawHtml blocks) and CSS (template styles).
 *
 * This is layer 1 of 3. Even if something slips through here, the preview iframe has no
 * `allow-scripts` (layer 2) and a Content-Security-Policy that forbids scripts (layer 3).
 */
import DOMPurify from 'dompurify'

let hooksInstalled = false

function installHooks(): void {
  if (hooksInstalled) return
  hooksInstalled = true
  // Every link opens in a new tab and cannot reach back into the opener window.
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank')
      node.setAttribute('rel', 'noopener noreferrer')
    }
  })
}

export interface SanitizeResult {
  html: string
  /** How many elements/attributes DOMPurify removed, so the UI can show a badge. */
  removedCount: number
}

export function sanitizeHtml(dirty: string): SanitizeResult {
  installHooks()
  const html = DOMPurify.sanitize(dirty, {
    // Default allow-list minus anything that can execute, load or submit.
    FORBID_TAGS: [
      'script',
      'iframe',
      'object',
      'embed',
      'form',
      'input',
      'textarea',
      'select',
      'meta',
      'link',
      'base',
      'style',
      'frame',
      'frameset',
    ],
    FORBID_ATTR: ['srcset', 'formaction', 'action'],
    ALLOW_DATA_ATTR: true, // our renderer's data-block markers
  })
  return { html, removedCount: DOMPurify.removed.length }
}

/**
 * Template CSS is injected into a <style> tag inside the sandboxed iframe. It can't touch the
 * editor's own page, but we still remove things that load external resources, run legacy
 * script-in-CSS, or break out of the <style> element.
 */
export function sanitizeCss(css: string): string {
  return css
    .replace(/<\/?\s*style[^>]*>/gi, '') // break-out attempt: </style><script>...
    .replace(/</g, '') // no markup at all inside CSS
    .replace(/@import[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, '(')
    .replace(/behavior\s*:/gi, 'x-behavior:')
    .replace(/-moz-binding\s*:/gi, 'x-binding:')
    .replace(/url\(\s*(['"]?)\s*javascript:[^)]*\)/gi, 'url()')
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Only http(s), mailto, tel, relative and "#" links survive; anything else becomes "#". */
export function safeUrl(url: string): string {
  const trimmed = url.trim()
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(trimmed)) return trimmed
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return '#' // javascript:, data:, vbscript: ...
  return trimmed ? `https://${trimmed}` : '#'
}

/** Like safeUrl but also allows data:image/* for uploaded images. */
export function safeImageSrc(src: string): string {
  const trimmed = src.trim()
  if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml);/i.test(trimmed)) return trimmed
  return safeUrl(trimmed)
}
