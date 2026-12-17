/**
 * Creating a template from scratch.
 *
 * A new template gets every field the JSON schema expects, so it exports in exactly the same
 * shape as the sample templates: a generated `_id`, version 1, DRAFT status, Mongo-style dates,
 * and a starter set of blocks + CSS chosen in the "New template" dialog.
 */
import { nanoid } from 'nanoid'
import { createBlock } from './blocks'
import { mongoNow } from './schema'
import type { Block, EditorTemplate, TemplateMeta } from './types'

export type StarterId = 'blank' | 'newsletter' | 'announcement'

export interface NewTemplateInput {
  name: string
  description: string
  category: string
  tags: string[]
  starter: StarterId
}

/** Owner fields we stamp on new templates. In a real app these come from the signed-in user. */
export const CURRENT_USER = { orgId: 'org_123456', userId: 'user_789', folderId: 'folder_001' }

/** Readable default CSS matching the class names render.ts emits. */
export const DEFAULT_STYLES = [
  "body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background: #f6f5f2; color: #2b2b2b; }",
  'h1 { font-size: 28px; line-height: 1.25; color: #1f1e1c; text-align: center; margin: 24px 0 12px; }',
  'p { font-size: 16px; line-height: 1.6; color: #4a4a4a; text-align: center; margin: 0 0 16px; }',
  'a.button { display: inline-block; padding: 12px 28px; border-radius: 8px; background: #4f7a6a; color: #ffffff; font-weight: 600; text-decoration: none; margin: 12px 0; }',
  'img { display: block; max-width: 100%; margin: 16px auto; border-radius: 8px; }',
  '.columns { width: 100%; table-layout: fixed; }',
  '.column { width: 50%; padding: 12px; vertical-align: top; font-size: 15px; color: #4a4a4a; }',
  '.divider { border-top: 1px solid #e3e0da; margin: 24px 0; }',
  '.footer { font-size: 12px; color: #8a8780; text-align: center; margin-top: 24px; }',
].join('\n')

function starterBlocks(starter: StarterId): Block[] {
  const with_ = <B extends Block>(block: B, props: Partial<B['props']>): B => ({
    ...block,
    props: { ...block.props, ...props },
  })
  switch (starter) {
    case 'blank':
      return []
    case 'newsletter':
      return [
        with_(createBlock('header'), { text: 'Hello {{firstName}}, here is your monthly update' }),
        with_(createBlock('paragraph'), {
          text: 'A quick look at what we shipped and what is coming next.',
        }),
        createBlock('image'),
        with_(createBlock('column'), { text: 'Feature one: a short description.' }),
        with_(createBlock('column'), { text: 'Feature two: a short description.' }),
        with_(createBlock('button'), { label: 'Read more', url: 'https://example.com' }),
        createBlock('divider'),
        with_(createBlock('rawHtml'), { html: "<div class='footer'>© 2026 Your Company</div>" }),
      ]
    case 'announcement':
      return [
        with_(createBlock('header'), { text: 'Something new is here' }),
        createBlock('image'),
        with_(createBlock('paragraph'), {
          text: 'Tell your readers what changed and why it matters to them.',
        }),
        with_(createBlock('button'), { label: 'See what is new', url: 'https://example.com' }),
        createBlock('divider'),
        with_(createBlock('rawHtml'), { html: "<div class='footer'>© 2026 Your Company</div>" }),
      ]
  }
}

/** Key order of the sample templates, so new templates export identically shaped JSON. */
const KEY_ORDER = [
  '_id',
  'orgId',
  'name',
  'description',
  'status',
  'version',
  'folderId',
  'blocks',
  'styles',
  'metadata',
  'createdBy',
  'createdAt',
  'updatedAt',
  '_class',
  'assetId',
]

export function createTemplate(input: NewTemplateInput): EditorTemplate {
  const now = mongoNow()
  const id = `tpl_${nanoid(24)}`
  const meta: TemplateMeta = {
    _id: id,
    orgId: CURRENT_USER.orgId,
    name: input.name.trim() || 'Untitled template',
    description: input.description.trim(),
    status: 'DRAFT',
    version: { $numberLong: '1' },
    folderId: CURRENT_USER.folderId,
    metadata: {
      category: input.category.trim() || 'Marketing',
      tags: input.tags,
      ownership: { type: 'org', orgId: CURRENT_USER.orgId, userId: CURRENT_USER.userId },
      createdBy: CURRENT_USER.userId,
      createdAt: now,
      updatedAt: now,
    },
    createdBy: CURRENT_USER.userId,
    createdAt: now,
    updatedAt: now,
    _class: 'com.triaxa.templateService.model.template.Template',
  }
  return {
    id,
    meta,
    blocks: starterBlocks(input.starter),
    styles: DEFAULT_STYLES,
    keyOrder: KEY_ORDER,
  }
}
