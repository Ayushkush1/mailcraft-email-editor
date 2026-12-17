/**
 * "New template": pick a starting point (with a live thumbnail of each), name it, done.
 * Everything the JSON schema needs (id, version, owner, dates) is filled in by core/factory.ts.
 */
import { useMemo, useState, type FormEvent } from 'react'
import { createTemplate, type StarterId } from '../../core/factory'
import { renderEmailDocument } from '../../core/render'
import { cn } from '../../lib/cn'
import { Button, Dialog, Field, TextArea, TextInput } from '../../components/ui'
import { useEditorStore } from '../../store/editorStore'
import { toast } from 'sonner'

const STARTERS: { id: StarterId; title: string; blurb: string }[] = [
  { id: 'blank', title: 'Blank page', blurb: 'Start from nothing' },
  { id: 'newsletter', title: 'Newsletter', blurb: 'Headline, story, two columns' },
  { id: 'announcement', title: 'Announcement', blurb: 'One big message and a button' },
]

export function NewTemplateDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useEditorStore((s) => s.createTemplate)
  const setStep = useEditorStore((s) => s.setStep)
  const [starter, setStarter] = useState<StarterId>('newsletter')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Marketing')
  const [tags, setTags] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const finalName = name.trim() || 'Untitled template'
    create({
      name: finalName,
      description,
      category,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      starter,
    })
    setStep('design')
    toast.success(`Created ${finalName}`, {
      description:
        starter === 'blank'
          ? 'Add your first block from the left.'
          : 'Click any part to make it yours.',
    })
    setName('')
    setDescription('')
    setTags('')
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Start a new email"
      description="Choose a starting point. You can change everything afterwards."
      width="max-w-[760px]"
    >
      <form onSubmit={submit} className="space-y-6">
        <div role="radiogroup" aria-label="Starting point" className="grid grid-cols-3 gap-3">
          {STARTERS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={starter === s.id}
              onClick={() => setStarter(s.id)}
              className={cn(
                'group overflow-hidden rounded-2xl border-2 bg-surface-2 text-left transition-all duration-200 ease-calm',
                starter === s.id
                  ? 'border-accent shadow-[0_8px_24px_-12px_var(--accent)]'
                  : 'border-transparent ring-1 ring-line hover:ring-line-strong',
              )}
            >
              <StarterThumb starter={s.id} />
              <div className="px-3.5 py-3">
                <p className="text-[14px] font-semibold text-ink">{s.title}</p>
                <p className="text-[12px] text-muted">{s.blurb}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Name">
            <TextInput
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Spring launch"
              required
            />
          </Field>
          <Field label="Category">
            <TextInput value={category} onChange={(e) => setCategory(e.target.value)} />
          </Field>
          <Field label="Description" hint="Helps you find it later.">
            <TextArea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-20"
              placeholder="What is this email for?"
            />
          </Field>
          <Field label="Tags" hint="Separate with commas.">
            <TextInput
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="launch, promo"
            />
          </Field>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Create template
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

/** A miniature, non-interactive render of the starter (same renderer as the real preview). */
function StarterThumb({ starter }: { starter: StarterId }) {
  const html = useMemo(() => {
    const t = createTemplate({ name: '', description: '', category: '', tags: [], starter })
    return renderEmailDocument(t.blocks, t.styles, {
      markers: false,
      variables: { firstName: 'Sam' },
    })
  }, [starter])
  return (
    <div className="relative h-40 overflow-hidden border-b border-line bg-white">
      {starter === 'blank' ? (
        <div className="flex h-full items-center justify-center">
          <span className="rounded-full border-2 border-dashed border-[#cfd2e2] px-4 py-2 text-[12px] font-medium text-[#6e7290]">
            Empty
          </span>
        </div>
      ) : (
        <iframe
          title={`${starter} starter preview`}
          sandbox=""
          srcDoc={html}
          tabIndex={-1}
          className="pointer-events-none absolute top-0 left-0 h-[640px] w-[640px] origin-top-left scale-[0.36] border-0"
        />
      )}
    </div>
  )
}
