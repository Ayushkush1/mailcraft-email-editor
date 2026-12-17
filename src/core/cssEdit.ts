/**
 * Read and change one CSS declaration in the template's stylesheet, e.g.
 *   getDeclaration(css, 'a.button', 'background')       -> '#ff6f61'
 *   setDeclaration(css, 'a.button', 'background', '#5146e5')
 *
 * This is what lets the visual "Email style" controls and the CSS code editor share one source
 * of truth: the controls don't keep their own settings, they read and write the same CSS text
 * the user can edit by hand. Everything else in the stylesheet (other rules, comments,
 * formatting, @media blocks) is left exactly as it was.
 *
 * Scope on purpose: top-level rules whose selector is exactly the one asked for. Rules inside
 * @media are not touched, and `h1, h2 {}` doesn't count as an `h1` rule.
 */

interface RuleSpan {
  selector: string
  /** Index of the first character after `{`. */
  bodyStart: number
  /** Index of the matching `}`. */
  bodyEnd: number
}

/** Find top-level rules (skipping @-blocks and comments) by walking the braces. */
function topLevelRules(css: string): RuleSpan[] {
  const rules: RuleSpan[] = []
  let depth = 0
  let selectorStart = 0
  let current: { selector: string; bodyStart: number; isAt: boolean } | null = null

  for (let i = 0; i < css.length; i++) {
    const ch = css[i]
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      i = end === -1 ? css.length : end + 1
      if (depth === 0) selectorStart = i + 1
      continue
    }
    if (ch === '{') {
      if (depth === 0) {
        const selector = css.slice(selectorStart, i).trim()
        current = { selector, bodyStart: i + 1, isAt: selector.startsWith('@') }
      }
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0 && current) {
        if (!current.isAt)
          rules.push({ selector: current.selector, bodyStart: current.bodyStart, bodyEnd: i })
        current = null
        selectorStart = i + 1
      }
      if (depth < 0) depth = 0
    }
  }
  return rules
}

const normalize = (selector: string) => selector.replace(/\s+/g, ' ').trim().toLowerCase()

/** Declarations of a rule body as [property, value] pairs, in order. */
function parseBody(body: string): [string, string][] {
  return body
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const i = d.indexOf(':')
      return i === -1
        ? ([d, ''] as [string, string])
        : ([d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()] as [string, string])
    })
}

/** Value of `property` in the last top-level rule for `selector` (the one that wins), or null. */
export function getDeclaration(css: string, selector: string, property: string): string | null {
  const target = normalize(selector)
  const prop = property.toLowerCase()
  let found: string | null = null
  for (const rule of topLevelRules(css)) {
    if (normalize(rule.selector) !== target) continue
    for (const [p, v] of parseBody(css.slice(rule.bodyStart, rule.bodyEnd)))
      if (p === prop) found = v
  }
  return found
}

/**
 * Set `property: value` on `selector`. Updates the last matching rule in place (keeping its
 * formatting style), or appends a new rule if none exists. An empty value removes the property.
 */
export function setDeclaration(
  css: string,
  selector: string,
  property: string,
  value: string,
): string {
  const target = normalize(selector)
  const prop = property.toLowerCase()
  const rule = topLevelRules(css)
    .filter((r) => normalize(r.selector) === target)
    .at(-1)

  if (!rule) {
    if (!value) return css
    const multiline = css.includes('\n')
    const block = multiline
      ? `${selector} {\n  ${prop}: ${value};\n}`
      : `${selector} { ${prop}: ${value}; }`
    return css.trim() ? `${css.trimEnd()}${multiline ? '\n\n' : ' '}${block}` : block
  }

  const body = css.slice(rule.bodyStart, rule.bodyEnd)
  const decls = parseBody(body)
  const existing = decls.findIndex(([p]) => p === prop)
  if (existing === -1 && value) decls.push([prop, value])
  else if (existing !== -1 && value) decls[existing] = [prop, value]
  else if (existing !== -1) decls.splice(existing, 1)

  // Keep the rule's own style: one declaration per line if it was written that way.
  const multiline = body.includes('\n')
  const newBody = multiline
    ? `\n${decls.map(([p, v]) => `  ${p}: ${v};`).join('\n')}\n`
    : ` ${decls.map(([p, v]) => `${p}: ${v};`).join(' ')} `
  return css.slice(0, rule.bodyStart) + newBody + css.slice(rule.bodyEnd)
}

/**
 * Normalise a CSS colour for the colour picker (which only accepts #rrggbb): expands #abc,
 * converts rgb()/rgba(), and returns null for anything else (gradients, named colours, vars).
 */
export function toHex(value: string | null): string | null {
  if (!value) return null
  const v = value.trim().toLowerCase()
  const rgb = v.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/)
  if (rgb)
    return `#${rgb
      .slice(1, 4)
      .map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0'))
      .join('')}`
  const short = v.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/)
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`
  if (/^#[0-9a-f]{6}$/.test(v)) return v
  const named: Record<string, string> = { white: '#ffffff', black: '#000000' }
  return named[v] ?? null
}
