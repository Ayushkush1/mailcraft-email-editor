/**
 * A small CSS inliner for email export.
 *
 * Many email apps (Gmail in some modes, Outlook) ignore or strip <style> blocks and only
 * honour `style="…"` attributes. Inlining copies each rule's declarations onto every element
 * it matches, in the same order the browser would apply them:
 *
 *   1. rules sorted by specificity (ids, then classes/attributes, then element names),
 *      ties broken by source order, later wins;
 *   2. the element's own `style` attribute last (it always wins, like in a browser);
 *   3. `!important` declarations beat normal ones.
 *
 * Rules inside @media stay in a <style> block (they can't be inlined), so phones still get the
 * responsive layout in apps that support it. Uses the browser's own CSS parser and selector
 * engine (CSSStyleSheet, querySelectorAll); no regex parsing of CSS or HTML.
 */

interface Decl {
  value: string
  important: boolean
  /** [ids, classes, elements, sourceIndex] for ordering. */
  rank: [number, number, number, number]
}

/** Specificity of one selector (no commas), as [ids, classes+attrs+pseudo-classes, elements]. */
export function specificity(selector: string): [number, number, number] {
  const s = selector.replace(/::?[a-z-]+\([^)]*\)/gi, ' ').replace(/\[[^\]]*\]/g, ' [a] ')
  const ids = (s.match(/#[\w-]+/g) ?? []).length
  const classes =
    (s.match(/\.[\w-]+/g) ?? []).length +
    (s.match(/\[a\]/g) ?? []).length +
    (s.match(/:(?!:)[\w-]+/g) ?? []).length
  const elements = (s.replace(/[#.:][\w-]+/g, ' ').match(/(^|[\s>+~])([a-z][\w-]*)/gi) ?? []).length
  return [ids, classes, elements]
}

function compareRank(a: Decl['rank'], b: Decl['rank']): number {
  for (let i = 0; i < 4; i++) if (a[i]! !== b[i]!) return a[i]! - b[i]!
  return 0
}

/** Split on top-level commas only. */
function splitSelectors(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of text) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) {
      out.push(cur.trim())
      cur = ''
    } else cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

/** Selectors that can't apply inline (states and pseudo-elements) are skipped. */
const NOT_INLINABLE =
  /:(hover|focus|active|visited|focus-visible|focus-within|target)|::?(before|after|placeholder|selection|first-line|first-letter)/i

/**
 * Inline `css` into the elements of `doc`. Returns the CSS that could not be inlined
 * (@media and similar), to keep in a <style> block.
 */
export function inlineCss(doc: Document, css: string): string {
  const rules = parseRules(css)
  if (!rules) return ''

  const perElement = new Map<Element, Map<string, Decl>>()
  const leftover: string[] = []
  let order = 0

  for (const rule of rules) {
    if (!isStyleRule(rule)) {
      leftover.push(rule.cssText) // @media, @font-face, @keyframes…
      continue
    }
    for (const selector of splitSelectors(rule.selectorText)) {
      order++
      if (NOT_INLINABLE.test(selector)) {
        leftover.push(`${selector} { ${rule.style.cssText} }`)
        continue
      }
      let matches: Element[]
      try {
        matches = Array.from(doc.querySelectorAll(selector))
      } catch {
        continue // a selector this engine doesn't understand
      }
      const [a, b, c] = specificity(selector)
      for (const el of matches) {
        const decls = perElement.get(el) ?? new Map<string, Decl>()
        // Read declarations as written (cssText keeps shorthands like `padding: 12px 25px`,
        // which keeps the email small), instead of the expanded longhand list.
        for (const [prop, value, important] of declarationsOf(rule.style.cssText)) {
          const next: Decl = { value, important, rank: [a, b, c, order] }
          const prev = decls.get(prop)
          const wins =
            !prev ||
            (next.important !== prev.important
              ? next.important
              : compareRank(next.rank, prev.rank) >= 0)
          if (wins) decls.set(prop, next)
        }
        perElement.set(el, decls)
      }
    }
  }

  for (const [el, decls] of perElement) {
    // The element's own style attribute wins over everything except !important rules.
    const own = new Map<string, string>()
    const existing = el.getAttribute('style')
    if (existing) {
      for (const part of existing.split(';')) {
        const i = part.indexOf(':')
        if (i > 0) own.set(part.slice(0, i).trim().toLowerCase(), part.slice(i + 1).trim())
      }
    }
    const merged: string[] = []
    for (const [prop, d] of decls) {
      if (own.has(prop) && !d.important) continue
      merged.push(`${prop}: ${d.value}${d.important ? ' !important' : ''}`)
    }
    for (const [prop, value] of own)
      if (!decls.get(prop)?.important) merged.push(`${prop}: ${value}`)
    if (merged.length) el.setAttribute('style', merged.join('; '))
  }

  return leftover.join('\n')
}

function isStyleRule(rule: CSSRule): rule is CSSStyleRule {
  return 'selectorText' in rule && 'style' in rule
}

/**
 * Parse CSS into rules with the browser's own parser: a constructable CSSStyleSheet where
 * available (all current browsers), otherwise a temporary <style> in the live document (jsdom).
 */
function parseRules(css: string): CSSRule[] | null {
  try {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    return Array.from(sheet.cssRules)
  } catch {
    const el = document.createElement('style')
    el.textContent = css
    document.head.appendChild(el)
    const rules = el.sheet ? Array.from(el.sheet.cssRules) : null
    el.remove()
    return rules
  }
}

/** "color: red; margin: 0 !important" -> [['color','red',false], ['margin','0',true]] */
function declarationsOf(cssText: string): [string, string, boolean][] {
  const out: [string, string, boolean][] = []
  for (const part of cssText.split(';')) {
    const i = part.indexOf(':')
    if (i <= 0) continue
    const prop = part.slice(0, i).trim().toLowerCase()
    let value = part.slice(i + 1).trim()
    const important = /!\s*important$/i.test(value)
    if (important) value = value.replace(/\s*!\s*important$/i, '')
    out.push([prop, value, important])
  }
  return out
}
