import { describe, expect, it } from 'vitest'
import sample from '../data/user_templates.json'
import { getDeclaration, setDeclaration, toHex } from './cssEdit'

const oneLine = sample[0]!.styles // Monthly Newsletter: all rules on one line

describe('reading CSS declarations', () => {
  it('reads values from the sample templates', () => {
    expect(getDeclaration(oneLine, 'a.button', 'background')).toBe('#ff6f61')
    expect(getDeclaration(oneLine, 'h1', 'color')).toBe('#2a2a2a')
    expect(getDeclaration(oneLine, 'body', 'font-family')).toBe("'Arial', sans-serif")
    expect(getDeclaration(oneLine, '.missing', 'color')).toBeNull()
  })

  it('ignores rules inside @media and comments', () => {
    const css =
      '/* h1 { color: red } */ h1 { color: blue } @media (max-width: 600px) { h1 { color: green } }'
    expect(getDeclaration(css, 'h1', 'color')).toBe('blue')
  })
})

describe('changing CSS declarations', () => {
  it('updates an existing value and leaves everything else untouched', () => {
    const next = setDeclaration(oneLine, 'a.button', 'background', '#5146e5')
    expect(getDeclaration(next, 'a.button', 'background')).toBe('#5146e5')
    expect(getDeclaration(next, 'a.button', 'padding')).toBe('12px 25px')
    // Only the a.button rule changed.
    const before = oneLine.replace(/a\.button \{[^}]*\}/, '')
    const after = next.replace(/a\.button \{[^}]*\}/, '')
    expect(after).toBe(before)
  })

  it('adds a property to an existing rule, or a new rule when needed', () => {
    const withProp = setDeclaration('h1 { color: red; }', 'h1', 'text-align', 'left')
    expect(withProp).toBe('h1 { color: red; text-align: left; }')
    expect(setDeclaration('h1 { color: red; }', 'p', 'color', '#333')).toBe(
      'h1 { color: red; } p { color: #333; }',
    )
  })

  it('keeps multi-line formatting', () => {
    const css = 'h1 {\n  color: red;\n}'
    expect(setDeclaration(css, 'h1', 'color', 'blue')).toBe('h1 {\n  color: blue;\n}')
  })

  it('removes a property when given an empty value', () => {
    expect(setDeclaration('h1 { color: red; margin: 0; }', 'h1', 'color', '')).toBe(
      'h1 { margin: 0; }',
    )
  })

  it('normalises colours for the colour picker', () => {
    expect(toHex('#FFF')).toBe('#ffffff')
    expect(toHex('#1a73e8')).toBe('#1a73e8')
    expect(toHex('linear-gradient(red, blue)')).toBeNull()
    expect(toHex('rgb(81, 70, 229)')).toBe('#5146e5')
  })
})
