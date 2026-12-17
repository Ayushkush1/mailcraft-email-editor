/**
 * Runtime validation for imported JSON (Zod).
 *
 * TypeScript types vanish at runtime, and an imported file is untrusted input, so we validate it.
 * We build the schema twice from one definition:
 *  - strict:  describes a correct template. Its errors become the warnings we show the user.
 *  - lenient: same fields, but each one falls back to a safe default instead of failing.
 * So a template with a missing `description` still loads (with a warning), while a value that
 * isn't an object at all is rejected.
 *
 * `RawTemplate` is inferred from the strict schema, so the type and the validator cannot drift.
 */
import { nanoid } from 'nanoid'
import { z } from 'zod'

/** MongoDB extended JSON, as used by the source service: { "$date": "2025-12-04T08:00:00.000Z" } */
export const MongoDateSchema = z.object({ $date: z.string() })
/** MongoDB extended JSON for 64-bit ints: { "$numberLong": "1" } */
export const MongoLongSchema = z.object({ $numberLong: z.string().regex(/^\d+$/) })

export type MongoDate = z.infer<typeof MongoDateSchema>
export type MongoLong = z.infer<typeof MongoLongSchema>

export const mongoNow = (): MongoDate => ({ $date: new Date().toISOString() })

export const RawBlockSchema = z.looseObject({ type: z.string().min(1), text: z.string() })
export type RawBlock = z.infer<typeof RawBlockSchema>

/**
 * `field(schema, fallback)` returns the schema unchanged in strict mode, or with `.catch(fallback)`
 * in lenient mode. One definition, two behaviours.
 */
function makeTemplateSchema(lenient: boolean) {
  // `.catch()` doesn't change the output type, so we keep the original schema type for inference.
  const field = <T extends z.ZodType>(schema: T, fallback: () => z.output<T>): T =>
    lenient ? (schema.catch(fallback) as unknown as T) : schema

  const ownership = z.looseObject({
    type: z.string(),
    orgId: z.string(),
    userId: z.string(),
  })

  const metadata = z.looseObject({
    category: field(z.string(), () => 'Uncategorized'),
    tags: field(z.array(z.string()), () => []),
    ownership: field(ownership, () => ({ type: 'user', orgId: '', userId: '' })),
    createdBy: field(z.string(), () => ''),
    createdAt: field(MongoDateSchema, mongoNow),
    updatedAt: field(MongoDateSchema, mongoNow),
  })

  return z.looseObject({
    _id: field(z.string().min(1), () => `tpl_${nanoid(24)}`),
    orgId: field(z.string(), () => ''),
    name: field(z.string().min(1), () => 'Untitled template'),
    description: field(z.string(), () => ''),
    status: field(z.string(), () => 'DRAFT'),
    version: field(MongoLongSchema, () => ({ $numberLong: '1' })),
    folderId: field(z.string(), () => ''),
    assetId: z.string().optional(),
    // In lenient mode, blocks are repaired one by one in parse.ts so a single bad block
    // doesn't throw away the rest; here we only insist on "an array of something".
    // (typed as RawBlock[] for inference; parse.ts treats the lenient result as unknown[]).
    blocks: lenient
      ? (z.array(z.unknown()).catch([]) as unknown as z.ZodArray<typeof RawBlockSchema>)
      : z.array(RawBlockSchema),
    styles: field(z.string(), () => ''),
    metadata: field(metadata, () => metadata.parse({})),
    createdBy: field(z.string(), () => ''),
    createdAt: field(MongoDateSchema, mongoNow),
    updatedAt: field(MongoDateSchema, mongoNow),
    _class: z.string().optional(),
  })
}

export const TemplateSchema = makeTemplateSchema(false)
export const LenientTemplateSchema = makeTemplateSchema(true)

export type RawTemplate = z.infer<typeof TemplateSchema>

/**
 * Everything except blocks and styles. Derived with `.omit()` rather than TS `Omit<>`, because
 * the loose schema adds an index signature and `Omit<>` would then lose the known keys.
 */
export const TemplateMetaSchema = TemplateSchema.omit({ blocks: true, styles: true })
export type TemplateMeta = z.infer<typeof TemplateMetaSchema>
