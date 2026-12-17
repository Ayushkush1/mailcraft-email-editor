import { beforeEach, describe, expect, it } from 'vitest'
import sample from '../data/user_templates.json'
import { parseTemplates } from '../core/parse'
import { selectActiveTemplate, useEditorStore } from './editorStore'

const store = () => useEditorStore.getState()
const blocks = () => selectActiveTemplate(store())!.blocks
const history = () => useEditorStore.temporal.getState()

beforeEach(() => {
  const { templates } = parseTemplates(sample)
  store().setTemplates(templates)
  useEditorStore.setState({ dirtyIds: [] })
  history().clear()
})

describe('editor store', () => {
  it('adds a block at an index and selects it', () => {
    const before = blocks().length
    const id = store().addBlock('button', 1)
    expect(blocks()).toHaveLength(before + 1)
    expect(blocks()[1]?.id).toBe(id)
    expect(store().selectedBlockId).toBe(id)
    expect(store().dirtyIds).toContain(store().activeId)
  })

  it('moves, duplicates and removes blocks', () => {
    const [a, b] = blocks()
    store().moveBlock(0, 1)
    expect(blocks()[0]?.id).toBe(b!.id)
    expect(blocks()[1]?.id).toBe(a!.id)

    store().duplicateBlock(a!.id)
    expect(blocks()[2]).toMatchObject({ type: a!.type, props: a!.props })
    expect(blocks()[2]?.id).not.toBe(a!.id)

    store().removeBlock(a!.id)
    expect(blocks().some((x) => x.id === a!.id)).toBe(false)
  })

  it('only updates props when the type matches', () => {
    const header = blocks().find((x) => x.type === 'header')!
    store().updateBlockProps(header.id, 'header', { text: 'New title' })
    expect(blocks().find((x) => x.id === header.id)?.props).toEqual({ text: 'New title' })
    // Wrong type: ignored (and a type error at compile time for the wrong props shape).
    store().updateBlockProps(header.id, 'button', { label: 'x' })
    expect(blocks().find((x) => x.id === header.id)?.props).toEqual({ text: 'New title' })
  })

  it('undoes and redoes edits, but not selection changes', () => {
    const original = blocks().length
    store().addBlock('divider')
    store().addBlock('divider')
    expect(blocks()).toHaveLength(original + 2)

    history().undo()
    expect(blocks()).toHaveLength(original + 1)
    history().undo()
    expect(blocks()).toHaveLength(original)
    history().redo()
    expect(blocks()).toHaveLength(original + 1)

    const steps = history().pastStates.length
    store().selectBlock(blocks()[0]!.id)
    expect(history().pastStates.length).toBe(steps)
  })

  it('groups rapid edits (typing) into one undo step', () => {
    const header = blocks().find((x) => x.type === 'header')!
    for (const text of ['H', 'He', 'Hel', 'Hell', 'Hello']) {
      store().updateBlockProps(header.id, 'header', { text })
    }
    expect(history().pastStates).toHaveLength(1)
    history().undo()
    expect(blocks().find((x) => x.id === header.id)?.props).toEqual(header.props)
  })

  it('bumps version only for edited templates on save', () => {
    const [first, second] = store().templates
    store().addBlock('divider')
    store().commitSave()
    const [f, s] = store().templates
    expect(f!.meta.version.$numberLong).toBe(String(Number(first!.meta.version.$numberLong) + 1))
    expect(s!.meta.version).toEqual(second!.meta.version)
    expect(store().dirtyIds).toEqual([])
  })
})
