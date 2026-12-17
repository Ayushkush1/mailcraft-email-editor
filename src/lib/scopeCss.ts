/**
 * Make a template's CSS apply only inside the editing canvas.
 *
 * The live preview uses an isolated iframe, but the canvas is part of the app page (it needs
 * drag handles, selection outlines, inline editing). If we injected the template's CSS as-is,
 * a rule like `h1 { color: pink }` or `body { background: ... }` would restyle the whole editor.
 *
 * So we parse the CSS with the browser's own parser (CSSStyleSheet) and prefix every selector:
 *   h1            -> .mc-email h1
 *   body          -> .mc-email
 *   body .footer  -> .mc-email .footer
 * Rules inside @media are scoped too. The CSS has already been through sanitizeCss.
 */
import { sanitizeCss } from '../core/sanitize'

export function scopeCss(css: string, scope: string): string {
  const sheet = new CSSStyleSheet()
  try {
    sheet.replaceSync(sanitizeCss(css))
  } catch {
    return ''
  }
  return Array.from(sheet.cssRules, (rule) => scopeRule(rule, scope)).join('\n')
}

function scopeRule(rule: CSSRule, scope: string): string {
  if (rule instanceof CSSStyleRule) {
    const selector = splitSelectors(rule.selectorText)
      .map((sel) => scopeSelector(sel, scope))
      .join(', ')
    return `${selector} { ${rule.style.cssText} }`
  }
  if (rule instanceof CSSMediaRule) {
    const inner = Array.from(rule.cssRules, (r) => scopeRule(r, scope)).join('\n')
    return `@media ${rule.conditionText} { ${inner} }`
  }
  // @font-face, @keyframes etc. don't target elements; keep as-is.
  return rule.cssText
}

function scopeSelector(selector: string, scope: string): string {
  const s = selector.trim()
  // html/body/:root refer to the email's outer document, which is our scope element.
  const root = s.match(/^(?:html\s*)?(?:body|:root|html)\b(.*)$/i)
  if (root) return `${scope}${root[1] ?? ''}`
  return `${scope} ${s}`
}

/** Split on top-level commas only, so `:is(h1, h2)` stays in one piece. */
function splitSelectors(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let current = ''
  for (const ch of text) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) {
      out.push(current)
      current = ''
    } else current += ch
  }
  if (current.trim()) out.push(current)
  return out
}
