/** Step 1, Write: dock on the left, the email in the middle, block settings when selected. */
import { cn } from '../../lib/cn'
import { selectActiveTemplate, selectSelectedBlock, useEditorStore } from '../../store/editorStore'
import { Canvas } from '../canvas/Canvas'
import { NextStep } from '../shell/NextStep'
import { BlockSheet } from './BlockSheet'
import { Dock } from './Dock'

export function WriteStep() {
  const selected = useEditorStore(selectSelectedBlock)
  const count = useEditorStore((s) => selectActiveTemplate(s)?.blocks.length ?? 0)
  return (
    <div
      className={cn(
        'grid h-full min-h-0 transition-[grid-template-columns] duration-300 ease-calm',
        selected ? 'grid-cols-[96px_1fr_380px]' : 'grid-cols-[96px_1fr_0px]',
      )}
    >
      <Dock />
      <div className="relative min-h-0 min-w-0 bg-desk">
        <Canvas />
        {!selected && count > 0 && <NextStep detail="Click any part of the email to change it." />}
      </div>
      <aside
        aria-label="Block settings"
        className="min-h-0 overflow-hidden border-l border-line bg-surface"
      >
        {selected && <BlockSheet block={selected} />}
      </aside>
    </div>
  )
}
