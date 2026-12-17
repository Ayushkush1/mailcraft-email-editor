/**
 * Blocks + CSS -> email HTML. Used by the live preview, the Code view and the HTML export.
 *
 * Each top-level element carries `data-block="<type>"`. That marker is what lets
 * htmlToBlocks.ts turn edited HTML back into blocks reliably (two-way sync).
 * Class names (h1, p, a.button, .divider, .columns/.column) match the sample templates'
 * CSS, so existing styles apply without changes.
 */
import { richTextToHtml } from './richText'
import { escapeHtml, safeImageSrc, safeUrl, sanitizeCss, sanitizeHtml } from './sanitize'
import { assertNever, type Block, type ColumnBlock } from './types'

export interface RenderOptions {
  /** Values for {{placeholders}}; unknown placeholders are left as typed. */
  variables?: Record<string, string>
  /** Leave out data-block markers (for the "copy email HTML" export). Default: include them. */
  markers?: boolean
}

export const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z_][\w.]*)\s*\}\}/g

export function applyVariables(text: string, variables?: Record<string, string>): string {
  if (!variables) return text
  return text.replace(PLACEHOLDER_RE, (match, key: string) => variables[key] ?? match)
}

/** Body HTML for a list of blocks. Consecutive `column` blocks share one table row. */
export function renderBlocksHtml(blocks: Block[], options: RenderOptions = {}): string {
  const out: string[] = []
  let columnRun: ColumnBlock[] = []

  const flushColumns = () => {
    if (columnRun.length === 0) return
    out.push(renderColumns(columnRun, options))
    columnRun = []
  }

  for (const block of blocks) {
    if (block.type === 'column') {
      columnRun.push(block)
      continue
    }
    flushColumns()
    out.push(renderBlock(block, options))
  }
  flushColumns()
  return out.join('\n')
}

function attr(name: string, options: RenderOptions): string {
  return options.markers === false ? '' : ` data-block="${name}"`
}

/** Paragraph/column text: may hold allow-listed inline formatting (see core/richText.ts). */
function richHtml(text: string, options: RenderOptions): string {
  return richTextToHtml(text, options.variables ? { variables: options.variables } : {})
}

/** Plain text -> safe HTML, with placeholders filled and newlines as <br>. */
function textHtml(text: string, options: RenderOptions): string {
  return escapeHtml(applyVariables(text, options.variables)).replace(/\n/g, '<br>')
}

export function renderBlock(block: Block, options: RenderOptions = {}): string {
  switch (block.type) {
    case 'header':
      return `<h1${attr('header', options)}>${textHtml(block.props.text, options)}</h1>`
    case 'paragraph':
      return `<p${attr('paragraph', options)}>${richHtml(block.props.text, options)}</p>`
    case 'image':
      return `<img${attr('image', options)} src="${escapeHtml(safeImageSrc(block.props.src))}" alt="${escapeHtml(block.props.alt)}">`
    case 'button':
      return (
        `<div${attr('button', options)} style="text-align:center">` +
        `<a class="button" href="${escapeHtml(safeUrl(block.props.url))}">${textHtml(block.props.label, options)}</a>` +
        `</div>`
      )
    case 'divider':
      return `<div${attr('divider', options)} class="divider"></div>`
    case 'column':
      return renderColumns([block], options)
    case 'rawHtml': {
      const { html } = sanitizeHtml(
        applyVariables(block.props.html, escapeValues(options.variables)),
      )
      return `<div${attr('rawHtml', options)}>${html}</div>`
    }
    case 'unknown':
      return `<div${attr('unknown', options)} data-type="${escapeHtml(block.props.originalType)}">${textHtml(block.props.text, options)}</div>`
    default:
      return assertNever(block)
  }
}

function renderColumns(columns: ColumnBlock[], options: RenderOptions): string {
  const cells = columns
    .map(
      (c) => `<td class="column"${attr('column', options)}>${richHtml(c.props.text, options)}</td>`,
    )
    .join('')
  return `<table class="columns" role="presentation"><tr>${cells}</tr></table>`
}

/** Variable values inserted into rawHtml must be escaped, or a value could inject markup. */
function escapeValues(vars?: Record<string, string>): Record<string, string> | undefined {
  if (!vars) return undefined
  return Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, escapeHtml(v)]))
}

/**
 * Base styles every preview gets, before the template's own CSS (so the template wins).
 * Keeps the email at a 600px column on desktop and full width on phones.
 */
const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
.email-container{max-width:600px;margin:0 auto;padding:24px 20px}
img{max-width:100%;height:auto}
.columns{width:100%;border-collapse:collapse}
@media (max-width:480px){
  .email-container{padding:16px 12px}
  .columns td{display:block;width:100%!important}
}`

/** CSP for the iframe: no scripts, no network except images and fonts. */
export const PREVIEW_CSP =
  "default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline'; font-src https: data:"

/** A complete HTML document for the sandboxed preview iframe (or for export). */
export function renderEmailDocument(
  blocks: Block[],
  css: string,
  options: RenderOptions & {
    title?: string
    /** No outer padding or width limit: for embedding one block in the canvas. */
    bare?: boolean
  } = {},
): string {
  const bareCss = options.bare
    ? 'html,body{margin:0!important;padding:0!important;background:transparent!important}.email-container{padding:0;max-width:none}'
    : ''
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">
<title>${escapeHtml(options.title ?? 'Email preview')}</title>
<style>${BASE_CSS}</style>
<style>${sanitizeCss(css)}</style>
${bareCss ? `<style>${bareCss}</style>` : ''}
</head>
<body>
<div class="email-container">
${renderBlocksHtml(blocks, options)}
</div>
</body>
</html>`
}
