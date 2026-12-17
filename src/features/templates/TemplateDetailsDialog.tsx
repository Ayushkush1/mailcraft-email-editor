/** Edit the active template's name, description, category, tags and status. */
import { useState } from 'react'
import { Button, Dialog, Field, TextArea, TextInput } from '../../components/ui'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'

const STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const

export function TemplateDetailsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Template details"
      description="Saved with the template when you export."
      width="max-w-[560px]"
    >
      {open && <DetailsForm onClose={onClose} />}
    </Dialog>
  )
}

function DetailsForm({ onClose }: { onClose: () => void }) {
  const template = useEditorStore(selectActiveTemplate)
  const updateMeta = useEditorStore((s) => s.updateMeta)
  const updateMetadata = useEditorStore((s) => s.updateMetadata)
  const [tagDraft, setTagDraft] = useState<string | null>(null)
  if (!template) return null
  const { meta } = template

  const commitTags = () => {
    if (tagDraft === null) return
    updateMetadata({
      tags: tagDraft
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    })
    setTagDraft(null)
  }

  return (
    <div className="space-y-4">
      <Field label="Name">
        <TextInput value={meta.name} onChange={(e) => updateMeta({ name: e.target.value })} />
      </Field>
      <Field label="Description">
        <TextArea
          value={meta.description}
          onChange={(e) => updateMeta({ description: e.target.value })}
          className="min-h-20"
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Category">
          <TextInput
            value={meta.metadata.category}
            onChange={(e) => updateMetadata({ category: e.target.value })}
          />
        </Field>
        <Field label="Status">
          <select
            value={meta.status}
            onChange={(e) => updateMeta({ status: e.target.value })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-[14px] text-ink focus:border-accent focus:outline-none"
          >
            {[...new Set([...STATUSES, meta.status])].map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Tags" hint="Separate with commas.">
        <TextInput
          value={tagDraft ?? meta.metadata.tags.join(', ')}
          onChange={(e) => setTagDraft(e.target.value)}
          onBlur={commitTags}
        />
      </Field>
      <p className="rounded-xl bg-surface-2 px-4 py-3 text-[12px] leading-relaxed text-muted">
        Version {meta.version.$numberLong}, created {fmt(meta.createdAt.$date)}, last saved{' '}
        {fmt(meta.updatedAt.$date)}. ID {meta._id}
      </p>
      <div className="flex justify-end">
        <Button
          variant="primary"
          onClick={() => {
            commitTags()
            onClose()
          }}
        >
          Done
        </Button>
      </div>
    </div>
  )
}

function fmt(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
