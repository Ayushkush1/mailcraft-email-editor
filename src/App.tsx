/**
 * App layout: a quiet top bar (template, the 2-step journey and Export, history), and below it the
 * current step. Each step shows only the tools it needs.
 */
import { useEffect } from 'react'
import { Toaster } from 'sonner'
import { useEditorStore } from './store/editorStore'
import { EditorDnd } from './features/dnd/EditorDnd'
import { ExportDialog } from './features/export/ExportDialog'
import { ReviewStep } from './features/review/ReviewStep'
import { TopBar } from './features/topbar/TopBar'
import { useShortcuts } from './features/useShortcuts'
import { DesignStep } from './features/design/DesignStep'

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
        {step === 'design' && (
          <EditorDnd>
            <DesignStep />
          </EditorDnd>
        )}
        {step === 'review' && <ReviewStep />}
      </main>
      <ExportDialog />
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
