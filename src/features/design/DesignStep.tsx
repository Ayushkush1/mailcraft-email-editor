/**
 * Step 1, Design: content and look on one screen.
 *
 *   Visual mode:  [block dock] [the email] [block settings, or Email style when nothing is selected]
 *   Code mode:    [the email]  [HTML + CSS editors]
 *
 * The email in the middle is the same live canvas in both modes, so every change, from a
 * control, a click on the email, or a line of code, shows up in the same place.
 *
 * On small screens the same pieces become one column: the email full width, an action bar at
 * the bottom (Add, Style, Code), and the panels open as a bottom sheet.
 */
import { Code2, MousePointer2, Palette, Plus, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { useIsCompact } from '../../lib/useMediaQuery'
import { IconButton, Segmented } from '../../components/ui'
import {
  selectActiveTemplate,
  selectSelectedBlock,
  useEditorStore,
  type DesignMode,
} from '../../store/editorStore'
import { insertBlock } from '../actions'
import { BLOCK_META, PALETTE } from '../blocks/blockMeta'
import { Canvas } from '../canvas/Canvas'
import { ZoomControls } from '../canvas/ZoomControls'
import { NextStep } from '../shell/NextStep'
import { BlockSheet } from './BlockSheet'
import { CodePanel } from './CodePanel'
import { Dock } from './Dock'
import { EmailStylePanel } from './EmailStylePanel'

export function DesignStep() {
  return useIsCompact() ? <CompactDesign /> : <WideDesign />
}

function ModeSwitch() {
  const mode = useEditorStore((s) => s.designMode)
  const setMode = useEditorStore((s) => s.setDesignMode)
  return (
    <div className="absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-2xl bg-surface/80 shadow-float backdrop-blur-md">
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
  )
}

function WideDesign() {
  const selected = useEditorStore(selectSelectedBlock)
  const count = useEditorStore((s) => selectActiveTemplate(s)?.blocks.length ?? 0)
  const code = useEditorStore((s) => s.designMode === 'code')

  return (
    <div
      className={cn(
        'grid h-full min-h-0 transition-[grid-template-columns] duration-300 ease-calm',
        code
          ? 'grid-cols-[0px_1fr_minmax(420px,48%)]'
          : 'grid-cols-[80px_1fr_320px] xl:grid-cols-[84px_1fr_360px]',
      )}
    >
      <div className="min-h-0 overflow-hidden">{!code && <Dock />}</div>

      <div className="relative min-h-0 min-w-0 bg-desk">
        <ModeSwitch />
        <ZoomControls />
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

type CompactPanel = 'add' | 'style' | 'code' | null

function CompactDesign() {
  const selected = useEditorStore(selectSelectedBlock)
  const selectBlock = useEditorStore((s) => s.selectBlock)
  const [panel, setPanel] = useState<CompactPanel>(null)
  const open = (p: CompactPanel) => {
    selectBlock(null)
    setPanel((cur) => (cur === p ? null : p))
  }

  return (
    <div className="relative h-full min-h-0 bg-desk">
      <Canvas />

      {selected ? (
        <BottomSheet title="Block settings" onClose={() => selectBlock(null)}>
          <BlockSheet block={selected} compact />
        </BottomSheet>
      ) : panel === 'style' ? (
        <BottomSheet title="Email style" onClose={() => setPanel(null)}>
          <EmailStylePanel />
        </BottomSheet>
      ) : panel === 'code' ? (
        <BottomSheet title="Code" onClose={() => setPanel(null)} tall>
          <CodePanel />
        </BottomSheet>
      ) : panel === 'add' ? (
        <BottomSheet title="Add a block" onClose={() => setPanel(null)}>
          <div className="grid grid-cols-4 gap-2 p-4">
            {PALETTE.map((type) => {
              const meta = BLOCK_META[type]
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    insertBlock(type)
                    setPanel(null)
                  }}
                  className="flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-ink-2 ring-1 ring-line active:bg-accent-soft"
                >
                  <meta.icon className="size-5" />
                  <span className="text-[12px] font-medium">{meta.label}</span>
                </button>
              )
            })}
          </div>
        </BottomSheet>
      ) : null}

      {!selected && !panel && (
        <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
          <div
            role="toolbar"
            aria-label="Design actions"
            className="flex gap-1 rounded-2xl border border-line bg-surface/95 p-1.5 shadow-float backdrop-blur-md"
          >
            <BarButton
              icon={<Plus className="size-4" />}
              label="Add"
              onClick={() => open('add')}
              primary
            />
            <BarButton
              icon={<Palette className="size-4" />}
              label="Style"
              onClick={() => open('style')}
            />
            <BarButton
              icon={<Code2 className="size-4" />}
              label="Code"
              onClick={() => open('code')}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function BarButton({
  icon,
  label,
  onClick,
  primary,
}: {
  icon: ReactNode
  label: string
  onClick: () => void
  primary?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-11 items-center gap-2 rounded-xl px-4 text-[14px] font-semibold',
        primary ? 'bg-accent text-accent-ink' : 'text-ink-2 active:bg-accent-soft',
      )}
    >
      {icon}
      {label}
    </button>
  )
}

/** A panel that slides up from the bottom on small screens; the email stays visible above it. */
function BottomSheet({
  title,
  onClose,
  children,
  tall,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  tall?: boolean
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        'sheet-up absolute inset-x-0 bottom-0 z-30 flex flex-col overflow-hidden rounded-t-3xl border-t border-line bg-surface shadow-float',
        tall ? 'h-[78%]' : 'max-h-[62%]',
      )}
    >
      <div className="flex shrink-0 items-center justify-between px-4 pt-2">
        <span aria-hidden className="mx-auto mb-1 h-1 w-10 rounded-full bg-line-strong" />
      </div>
      <div className="absolute top-2 right-2 z-10">
        <IconButton label={`Close ${title.toLowerCase()}`} onClick={onClose}>
          <X className="size-4" />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </section>
  )
}
