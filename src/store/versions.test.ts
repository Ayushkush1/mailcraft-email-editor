import { beforeEach, describe, expect, it } from 'vitest'
import sample from '../data/user_templates.json'
import { parseTemplates } from '../core/parse'
import { selectActiveTemplate, useEditorStore } from './editorStore'
import { startVersionTracking, useVersions } from './versions'

const store = () => useEditorStore.getState()
let stop: (() => void) | undefined

beforeEach(() => {
  stop?.()
  localStorage.clear()
  useVersions.getState().load({})
  store().setTemplates(parseTemplates(sample).templates)
  useEditorStore.setState({ dirtyIds: [] })
  stop = startVersionTracking()
})

describe('version history', () => {
  it('keeps the original of every template', () => {
    const id = store().activeId!
    const list = useVersions.getState().byTemplate[id]!
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ kind: 'original', version: '1' })
  })

  it('records a snapshot each time a version is saved', () => {
    const id = store().activeId!
    store().addBlock('divider')
    store().commitSave()
    store().addBlock('divider')
    store().commitSave()
    const list = useVersions.getState().byTemplate[id]!
    expect(list.map((v) => v.version)).toEqual(['1', '2', '3'])
    expect(list[2]!.snapshot.blocks.length).toBe(list[0]!.snapshot.blocks.length + 2)
  })

  it('restores an earlier version as an undoable edit, keeping identity and version', () => {
    const id = store().activeId!
    const original = useVersions.getState().byTemplate[id]![0]!
    store().addBlock('divider')
    store().commitSave() // now version 2
    const old = parseTemplates([original.snapshot]).templates[0]!
    store().restoreVersion(id, old)
    const t = selectActiveTemplate(store())!
    expect(t.blocks.length).toBe(original.snapshot.blocks.length)
    expect(t.meta._id).toBe(id)
    expect(t.meta.version.$numberLong).toBe('2')
    expect(store().dirtyIds).toContain(id)
    useEditorStore.temporal.getState().undo()
    expect(selectActiveTemplate(store())!.blocks.length).toBe(original.snapshot.blocks.length + 1)
  })
})
