/**
 * "Email-ready" HTML for sending through an email platform, as opposed to the browser preview.
 *
 * What changes compared with renderEmailDocument:
 *  - Layout uses nested tables (an outer full-width table for the background, an inner 600px
 *    table for content). Tables are the one layout every email app, including Outlook, renders.
 *  - CSS is inlined into style attributes (core/inlineCss.ts); only @media rules stay in <style>.
 *  - The body background is also put on the outer table, because many apps drop <body> styles.
 *  - No data-block markers and no CSP meta tag (those are for the editor's preview only).
 */
import { toHex } from './cssEdit'
import { inlineCss } from './inlineCss'
import { applyVariables, renderBlocksHtml } from './render'
import { escapeHtml, sanitizeCss } from './sanitize'
import type { Block } from './types'

const EMAIL_BASE_CSS = `
img { max-width: 100%; height: auto; border: 0; }
.columns { width: 100%; border-collapse: collapse; }
@media only screen and (max-width: 480px) {
  .email-body { padding: 16px 12px !important; }
  .columns td { display: block !important; width: 100% !important; }
}`

export function renderEmailForSending(
  blocks: Block[],
  css: string,
  options: { title?: string; variables?: Record<string, string> } = {},
): string {
  const body = renderBlocksHtml(blocks, {
    markers: false,
    ...(options.variables ? { variables: options.variables } : {}),
  })
  const title = escapeHtml(applyVariables(options.title ?? 'Email', options.variables))
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;">
<table role="presentation" class="email-bg" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td align="center">
<table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
<tr><td class="email-body" style="padding:24px 20px;">
${body}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`

  const doc = new DOMParser().parseFromString(html, 'text/html')
  const leftover = inlineCss(doc, `${EMAIL_BASE_CSS}\n${sanitizeCss(css)}`)

  // Copy the body's background and font onto the outer table, which email apps keep.
  const bodyStyle = doc.body.getAttribute('style') ?? ''
  const bg = bodyStyle.match(/background(?:-color)?\s*:\s*([^;]+)/i)?.[1]?.trim()
  const outer = doc.querySelector('.email-bg')
  if (outer) {
    const carry = bodyStyle
      .split(';')
      .filter((d) => /^\s*(background|background-color|font-family|color)\s*:/i.test(d))
      .join(';')
    if (carry) outer.setAttribute('style', `${carry};${outer.getAttribute('style') ?? ''}`)
    const hex = toHex(bg ?? null)
    if (hex) outer.setAttribute('bgcolor', hex) // Outlook reads bgcolor, not CSS backgrounds
  }

  if (leftover.trim()) {
    const style = doc.createElement('style')
    style.textContent = leftover
    doc.head.appendChild(style)
  }
  return `<!doctype html>\n${doc.documentElement.outerHTML}`
}
