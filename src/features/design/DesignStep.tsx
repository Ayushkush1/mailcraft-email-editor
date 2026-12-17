/**
 * Step 1, Design: content and look on one screen.
 *
 *   Visual mode:  [block dock] [the email] [block settings, or Email style when nothing is selected]
 *   Code mode:    [the email]  [HTML + CSS editors]
 *
 * The email in the middle is the same live canvas in both modes, so every change, from a
 * control, a click on the email, or a line of code, shows up in the same place.
 */
import { Code2, MousePointer2 } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Segmented } from '../../components/ui'
import {
  selectActiveTemplate,
  selectSelectedBlock,
  useEditorStore,
  type DesignMode,
} from '../../store/editorStore'
import { Canvas } from '../canvas/Canvas'
import { NextStep } from '../shell/NextStep'
import { BlockSheet } from './BlockSheet'
import { CodePanel } from './CodePanel'
import { Dock } from './Dock'
import { EmailStylePanel } from './EmailStylePanel'

export function DesignStep() {
  const selected = useEditorStore(selectSelectedBlock)
  const count = useEditorStore((s) => selectActiveTemplate(s)?.blocks.length ?? 0)
  const mode = useEditorStore((s) => s.designMode)
  const setMode = useEditorStore((s) => s.setDesignMode)
  const code = mode === 'code'

  return (
    <div
      className={cn(
        'grid h-full min-h-0 transition-[grid-template-columns] duration-300 ease-calm',
        code ? 'grid-cols-[0px_1fr_minmax(480px,48%)]' : 'grid-cols-[96px_1fr_380px]',
      )}
    >
      <div className="min-h-0 overflow-hidden">{!code && <Dock />}</div>

      <div className="relative min-h-0 min-w-0 bg-desk">
        <div className="absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-2xl bg-surface/80 shadow-float backdrop-blur-md">
          <Segmented<DesignMode>
            label="Editing mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'visual', label: 'Visual', icon: <MousePointer2 className="size-3.5" /> },
              { value: 'code', label: 'Code', icon: <Code2 className="size-3.5" /> },
            ]}
          />
        </div>
        <Canvas />
        {!selected && count > 0 && (
          <NextStep
            detail={
              code
                ? 'Edits in the code show up on the email as you type.'
                : 'Click any part of the email to change it.'
            }
          />
        )}
      </div>

      <aside
        aria-label={code ? 'Code' : selected ? 'Block settings' : 'Email style'}
        className="min-h-0 overflow-hidden border-l border-line bg-surface"
      >
        {code ? <CodePanel /> : selected ? <BlockSheet block={selected} /> : <EmailStylePanel />}
      </aside>
    </div>
  )
}
