/**
 * App layout: a quiet top bar (template, the 4-step journey, history), and below it the
 * current step. Each step shows only the tools it needs.
 */
import { useEffect } from 'react'
import { Toaster } from 'sonner'
import { useEditorStore } from './store/editorStore'
import { EditorDnd } from './features/dnd/EditorDnd'
import { ExportStep } from './features/export/ExportStep'
import { ReviewStep } from './features/review/ReviewStep'
import { StyleStep } from './features/style/StyleStep'
import { TopBar } from './features/topbar/TopBar'
import { useShortcuts } from './features/useShortcuts'
import { WriteStep } from './features/write/WriteStep'

export default function App() {
  const step = useEditorStore((s) => s.step)
  const theme = useEditorStore((s) => s.theme)
  useShortcuts()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <div className="grid h-full grid-rows-[auto_1fr] overflow-hidden">
      <TopBar />
      <main key={step} className="step-in min-h-0">
        {step === 'write' && (
          <EditorDnd>
            <WriteStep />
          </EditorDnd>
        )}
        {step === 'style' && <StyleStep />}
        {step === 'review' && <ReviewStep />}
        {step === 'export' && <ExportStep />}
      </main>
      <Toaster
        theme={theme}
        position="bottom-center"
        offset={96}
        toastOptions={{
          className:
            '!rounded-2xl !border-line !bg-surface !text-ink !shadow-float !font-sans !text-[14px]',
        }}
      />
    </div>
  )
}
