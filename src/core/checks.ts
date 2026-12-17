/**
 * Pre-send checks shown in the Review step. Pure function: template in, list of findings out.
 *
 * Each finding can point at a block, so the UI can take the user straight to the problem.
 * "warning" = the reader will see something broken; "tip" = worth a look, not broken.
 */
import { applyVariables, PLACEHOLDER_RE } from './render'
import { richTextToPlain } from './richText'
import { safeUrl, sanitizeHtml } from './sanitize'
import type { EditorTemplate } from './types'

export interface Finding {
  id: string
  severity: 'warning' | 'tip'
  blockId?: string
  title: string
  detail: string
}

const LOCAL_HOST = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?\//i

export function runChecks(template: EditorTemplate, variables: Record<string, string>): Finding[] {
  const out: Finding[] = []
  const { blocks } = template

  if (blocks.length === 0) {
    out.push({
      id: 'empty',
      severity: 'warning',
      title: 'The email is empty',
      detail: 'Add at least a headline and some text.',
    })
    return out
  }

  blocks.forEach((b, i) => {
    const at = `Block ${i + 1}`
    const add = (severity: Finding['severity'], key: string, title: string, detail: string) =>
      out.push({ id: `${b.id}:${key}`, severity, blockId: b.id, title, detail: `${at}. ${detail}` })

    switch (b.type) {
      case 'header':
      case 'paragraph':
      case 'column':
        if (!richTextToPlain(b.props.text).trim())
          add(
            'warning',
            'empty',
            `Empty ${b.type === 'header' ? 'headline' : 'text'}`,
            'Readers will see a blank gap.',
          )
        break
      case 'image':
        if (!b.props.src.trim())
          add('warning', 'nosrc', 'Image has no address', 'Paste an image URL or remove the block.')
        else if (LOCAL_HOST.test(b.props.src))
          add(
            'warning',
            'local',
            'Image is on a local server',
            'Readers can’t reach localhost addresses, so the image won’t show.',
          )
        if (!b.props.alt.trim())
          add(
            'tip',
            'alt',
            'Image has no description',
            'Alt text is read aloud by screen readers and shown when images are blocked.',
          )
        break
      case 'button': {
        const url = b.props.url.trim()
        if (!b.props.label.trim())
          add('warning', 'label', 'Button has no label', 'Readers won’t know what it does.')
        if (!url) add('warning', 'nourl', 'Button has no link', 'Clicking it will go nowhere.')
        else if (safeUrl(url) === '#')
          add(
            'warning',
            'badurl',
            'Button link isn’t allowed',
            'Only web, email and phone links are sent.',
          )
        break
      }
      case 'rawHtml': {
        const { removedCount } = sanitizeHtml(b.props.html)
        if (removedCount > 0)
          add(
            'tip',
            'unsafe',
            `${removedCount} unsafe ${removedCount === 1 ? 'part' : 'parts'} removed`,
            'Scripts, event handlers and forms never reach readers.',
          )
        break
      }
      case 'divider':
      case 'unknown':
        break
    }
  })

  const used = new Set<string>()
  for (const b of blocks) {
    const text =
      'text' in b.props
        ? b.props.text
        : 'label' in b.props
          ? b.props.label
          : 'html' in b.props
            ? b.props.html
            : ''
    for (const m of text.matchAll(PLACEHOLDER_RE)) if (m[1]) used.add(m[1])
  }
  for (const key of used) {
    if (applyVariables(`{{${key}}}`, variables) === `{{${key}}}`) {
      out.push({
        id: `var:${key}`,
        severity: 'tip',
        title: `No sample value for ${key}`,
        detail: 'Add one to see how the personalised email reads.',
      })
    }
  }

  return out.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'warning' ? -1 : 1))
}

/** Exported for tests: is the block list free of warnings? */
export const isReadyToSend = (findings: Finding[]) =>
  !findings.some((f) => f.severity === 'warning')
