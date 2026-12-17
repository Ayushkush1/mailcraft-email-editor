import { describe, expect, it } from 'vitest'
import sample from '../data/user_templates.json'
import { renderEmailForSending } from './emailHtml'
import { inlineCss, specificity } from './inlineCss'
import { parseTemplates } from './parse'

const docFrom = (html: string) => new DOMParser().parseFromString(html, 'text/html')

describe('CSS inliner', () => {
  it('ranks selectors by specificity', () => {
    expect(specificity('a.button')).toEqual([0, 1, 1])
    expect(specificity('#hero h1')).toEqual([1, 0, 1])
    expect(specificity('.footer p')).toEqual([0, 1, 1])
  })

  it('applies more specific rules over less specific ones, regardless of order', () => {
    const doc = docFrom('<a class="button">x</a>')
    inlineCss(doc, 'a.button { color: red; } a { color: blue; }')
    expect(doc.querySelector('a')!.getAttribute('style')).toContain('color: red')
  })

  it('lets later rules win on equal specificity, and keeps the element’s own style', () => {
    const doc = docFrom('<p style="margin: 0">x</p>')
    inlineCss(doc, 'p { color: red; margin: 10px; } p { color: green; }')
    const style = doc.querySelector('p')!.getAttribute('style')!
    expect(style).toContain('color: green')
    expect(style).toContain('margin: 0')
    expect(style).not.toContain('margin: 10px')
  })

  it('respects !important', () => {
    const doc = docFrom('<p class="x">x</p>')
    inlineCss(doc, '.x { color: red !important; } .x { color: blue; }')
    expect(doc.querySelector('p')!.getAttribute('style')).toContain('red')
  })

  it('keeps @media and :hover rules out of style attributes', () => {
    const doc = docFrom('<a>x</a>')
    const left = inlineCss(
      doc,
      'a { color: red } a:hover { color: blue } @media (max-width: 480px) { a { color: green } }',
    )
    expect(doc.querySelector('a')!.getAttribute('style')).toBe('color: red')
    expect(left).toContain('@media')
    expect(left).toContain(':hover')
  })
})

describe('email-ready export', () => {
  it('wraps content in tables and inlines the template styles', () => {
    const t = parseTemplates(sample).templates[0]!
    const html = renderEmailForSending(t.blocks, t.styles, { title: t.meta.name })
    const doc = docFrom(html)
    expect(doc.querySelector('table.email-bg')).not.toBeNull()
    expect(doc.querySelector('table.email-container')?.getAttribute('width')).toBe('600')
    expect(doc.querySelector('a.button')!.getAttribute('style')).toMatch(
      /background: (#ff6f61|rgb\(255, 111, 97\))/,
    )
    expect(doc.querySelector('table.email-bg')!.getAttribute('bgcolor')).toBe('#f9f9f9')
    expect(html).not.toContain('data-block')
    expect(html).not.toContain('Content-Security-Policy')
  })
})
