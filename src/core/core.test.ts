import { describe, expect, it } from 'vitest'
import sample from '../data/user_templates.json'
import { blockToRaw, createBlock, rawToBlock } from './blocks'
import { createTemplate } from './factory'
import { htmlToBlocks } from './htmlToBlocks'
import { parseTemplates, parseTemplatesJson } from './parse'
import { renderBlocksHtml, renderEmailDocument } from './render'
import { safeUrl, sanitizeCss, sanitizeHtml } from './sanitize'
import { serializeTemplate } from './serialize'

describe('import → export round-trip', () => {
  it('loads every sample template with no issues', () => {
    const { templates, issues } = parseTemplates(sample)
    expect(issues).toEqual([])
    expect(templates).toHaveLength(sample.length)
  })

  it('exports exactly the same JSON (values and key order) when nothing was edited', () => {
    const { templates } = parseTemplates(sample)
    templates.forEach((t, i) => {
      expect(JSON.stringify(serializeTemplate(t))).toBe(JSON.stringify(sample[i]))
    })
  })

  it('bumps version and updatedAt on save, keeps everything else', () => {
    const [t] = parseTemplates(sample).templates
    const saved = serializeTemplate(t!, { touch: true })
    expect(saved.version.$numberLong).toBe('2')
    expect(saved.updatedAt.$date).not.toBe(sample[0]!.updatedAt.$date)
    expect(saved.createdAt).toEqual(sample[0]!.createdAt)
    expect(saved._class).toBe(sample[0]!._class)
  })
})

describe('block encoding', () => {
  it('splits buttons on the last pipe', () => {
    const b = rawToBlock({ type: 'button', text: 'A|B|https://x.com' })
    expect(b).toMatchObject({ type: 'button', props: { label: 'A|B', url: 'https://x.com' } })
    expect(blockToRaw(b).text).toBe('A|B|https://x.com')
  })

  it('round-trips image alt text and leaves plain URLs untouched', () => {
    const withAlt = rawToBlock({ type: 'image', text: 'https://x.com/a.png|A cat' })
    expect(withAlt).toMatchObject({ props: { src: 'https://x.com/a.png', alt: 'A cat' } })
    expect(blockToRaw(withAlt).text).toBe('https://x.com/a.png|A cat')
    expect(blockToRaw(rawToBlock({ type: 'image', text: 'https://x.com/a.png' })).text).toBe(
      'https://x.com/a.png',
    )
  })

  it('keeps unknown block types for lossless export', () => {
    const b = rawToBlock({ type: 'video', text: 'https://v.com' })
    expect(b.type).toBe('unknown')
    expect(blockToRaw(b)).toEqual({ type: 'video', text: 'https://v.com' })
  })
})

describe('malformed input', () => {
  it('reports invalid JSON instead of throwing', () => {
    const r = parseTemplatesJson('{ not json')
    expect(r.templates).toHaveLength(0)
    expect(r.issues[0]?.severity).toBe('error')
  })

  it('skips a non-object template but loads the rest', () => {
    const r = parseTemplates([42, sample[0]])
    expect(r.templates).toHaveLength(1)
    expect(r.issues).toEqual([expect.objectContaining({ severity: 'error', index: 0 })])
  })

  it('repairs missing fields and bad blocks with warnings', () => {
    const r = parseTemplates([
      { name: 'Broken', blocks: [{ type: 'header' }, 'nope', { type: 'paragraph', text: 'ok' }] },
    ])
    const t = r.templates[0]!
    expect(t.meta._id).toMatch(/^tpl_/)
    expect(t.meta.description).toBe('')
    expect(t.blocks.map((b) => b.type)).toEqual(['header', 'paragraph'])
    expect(r.issues.every((i) => i.severity === 'warning')).toBe(true)
    expect(r.issues.map((i) => i.path)).toContain('blocks.1')
  })

  it('drops prototype-polluting keys', () => {
    parseTemplatesJson('[{"name":"x","__proto__":{"polluted":true}}]')
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })
})

describe('security', () => {
  it('strips scripts and event handlers from raw HTML', () => {
    const { html, removedCount } = sanitizeHtml(
      '<img src=x onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">x</a>',
    )
    expect(html).not.toMatch(/onerror|<script|javascript:/i)
    expect(removedCount).toBeGreaterThan(0)
  })

  it('forces safe link attributes', () => {
    expect(sanitizeHtml('<a href="https://a.com">a</a>').html).toContain(
      'rel="noopener noreferrer"',
    )
  })

  it('blocks CSS break-outs and imports', () => {
    const css = sanitizeCss('p{color:red}</style><script>alert(1)</script>@import url(x.css);')
    expect(css).not.toMatch(/<|@import/i)
  })

  it('neutralises dangerous URLs in buttons', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('#')
    expect(safeUrl('example.com')).toBe('https://example.com')
  })

  it('puts a no-script CSP in every preview document', () => {
    expect(renderEmailDocument([], '')).toContain("default-src 'none'")
  })
})

describe('code mode sync (HTML → blocks)', () => {
  it('blocks → HTML → blocks returns the same content for every sample template', () => {
    for (const t of parseTemplates(sample).templates) {
      const back = htmlToBlocks(renderBlocksHtml(t.blocks), t.blocks)
      const strip = (bs: typeof t.blocks) =>
        bs.map((b) => (b.type === 'rawHtml' ? { type: b.type } : { type: b.type, props: b.props }))
      expect(strip(back)).toEqual(strip(t.blocks))
      expect(back.map((b) => b.id)).toEqual(t.blocks.map((b) => b.id)) // ids are stable
    }
  })

  it('keeps unrecognised markup as a rawHtml block', () => {
    const [b] = htmlToBlocks('<section class="hero"><b>Hi</b></section>')
    expect(b).toMatchObject({
      type: 'rawHtml',
      props: { html: '<section class="hero"><b>Hi</b></section>' },
    })
  })

  it('maps plain hand-written HTML to blocks', () => {
    const types = htmlToBlocks('<h2>T</h2><p>a<br>b</p><hr><a class="button" href="/x">Go</a>').map(
      (b) => b.type,
    )
    expect(types).toEqual(['header', 'paragraph', 'divider', 'button'])
  })

  it('fills {{variables}} in preview', () => {
    const html = renderBlocksHtml(
      [{ ...createBlock('header'), props: { text: 'Hi {{firstName}}' } }],
      {
        variables: { firstName: '<Ayush>' },
      },
    )
    expect(html).toContain('Hi &lt;Ayush&gt;')
  })
})

describe('new template', () => {
  it('creates a template that exports with the full schema and re-imports cleanly', () => {
    const t = createTemplate({
      name: 'Welcome',
      description: 'Onboarding',
      category: 'Lifecycle',
      tags: ['welcome'],
      starter: 'newsletter',
    })
    const json = JSON.stringify([serializeTemplate(t)])
    const again = parseTemplatesJson(json)
    expect(again.issues).toEqual([])
    expect(again.templates[0]?.blocks.length).toBe(t.blocks.length)
  })
})

describe('pre-send checks', () => {
  it('flags local images, missing links and missing alt text', async () => {
    const { runChecks } = await import('./checks')
    const t = parseTemplates(sample).templates.find((x) =>
      x.blocks.some((b) => b.type === 'image'),
    )!
    const findings = runChecks(t, { firstName: 'A' })
    expect(findings.some((f) => f.title === 'Image is on a local server')).toBe(true)
    expect(findings.some((f) => f.title === 'Image has no description')).toBe(true)
    expect(findings[0]?.severity).toBe('warning') // warnings sort first
  })

  it('reports placeholders without a sample value', async () => {
    const { runChecks } = await import('./checks')
    const t = createTemplate({
      name: 'x',
      description: '',
      category: '',
      tags: [],
      starter: 'newsletter',
    })
    expect(runChecks(t, {}).some((f) => f.id === 'var:firstName')).toBe(true)
    expect(runChecks(t, { firstName: 'A' }).some((f) => f.id === 'var:firstName')).toBe(false)
  })

  it('counts HTML that did not match a block', async () => {
    const { parseHtmlBlocks } = await import('./htmlToBlocks')
    expect(
      parseHtmlBlocks('<h1>a</h1><section>x</section><div data-block="rawHtml">y</div>').unmatched,
    ).toBe(1)
  })
})

describe('CSS tidy-up', () => {
  it('spreads one-line CSS over lines without changing the rules', async () => {
    const { formatCss } = await import('../lib/formatCss')
    const css = 'h1{color:red;margin:0} p{font-size:16px}'
    const out = formatCss(css)
    expect(out).toBe('h1 {\n  color:red;\n  margin:0;\n}\n\np {\n  font-size:16px;\n}')
    const strip = (x: string) => x.replace(/[\s;]/g, '')
    expect(strip(out)).toBe(strip(css))
    expect(formatCss(out)).toBe(out) // already multi-line: left alone
  })
})

describe('inline rich text', () => {
  it('keeps plain text plain and formatted text as allow-listed HTML', async () => {
    const { htmlToRichText, richTextToHtml } = await import('./richText')
    expect(htmlToRichText('Hello <b>world</b>')).toBe('Hello <b>world</b>')
    expect(htmlToRichText('Tom &amp; Jerry')).toBe('Tom & Jerry') // no formatting -> plain text
    expect(htmlToRichText('<strong>a</strong><em>b</em>')).toBe('<b>a</b><i>b</i>')
    expect(htmlToRichText('<div>one</div><div>two</div>')).toBe('one\ntwo')
    expect(richTextToHtml('a < b & c')).toBe('a &lt; b &amp; c')
  })

  it('strips anything that is not inline formatting, and makes links safe', async () => {
    const { htmlToRichText } = await import('./richText')
    const out = htmlToRichText(
      '<b onclick="x()">Hi</b><script>alert(1)</script><a href="javascript:alert(1)">l</a><img src=x>',
    )
    expect(out).toBe('<b>Hi</b><a href="#">l</a>')
  })

  it('renders formatting in the email and survives the code-editor round trip', () => {
    const block = {
      ...createBlock('paragraph'),
      props: { text: 'Save <b>50%</b> on <a href="https://x.com">shoes</a>' },
    }
    const html = renderBlocksHtml([block])
    expect(html).toContain('<b>50%</b>')
    expect(html).toContain('href="https://x.com"')
    const [back] = htmlToBlocks(html)
    expect(back).toMatchObject({
      type: 'paragraph',
      props: { text: 'Save <b>50%</b> on <a href="https://x.com">shoes</a>' },
    })
  })
})
