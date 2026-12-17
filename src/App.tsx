/**
 * App layout:
 *   [ top bar                                   ]
 *   [ palette | canvas  (| preview) | inspector ]
 * View mode (Edit / Split / Preview) decides what the centre shows.
 */
import { useEffect } from 'react'
import { Toaster } from 'sonner'
import { cn } from './lib/cn'
import { useEditorStore } from './store/editorStore'
import { Canvas } from './features/canvas/Canvas'
import { EditorDnd } from './features/dnd/EditorDnd'
import { Inspector } from './features/inspector/Inspector'
import { Palette } from './features/palette/Palette'
import { PreviewPane } from './features/preview/PreviewPane'
import { TopBar } from './features/topbar/TopBar'
import { useShortcuts } from './features/useShortcuts'

export default function App() {
  const viewMode = useEditorStore((s) => s.viewMode)
  const theme = useEditorStore((s) => s.theme)
  useShortcuts()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <div className="grid h-full grid-rows-[auto_1fr] overflow-hidden">
      <TopBar />
      <EditorDnd>
        <div
          className={cn(
            'grid min-h-0 transition-[grid-template-columns] duration-300 ease-calm',
            viewMode === 'preview'
              ? 'grid-cols-[0px_1fr_0px]'
              : 'grid-cols-[264px_1fr_320px] xl:grid-cols-[272px_1fr_340px]',
          )}
        >
          <aside
            aria-label="Blocks"
            className="min-h-0 overflow-y-auto overflow-x-hidden border-r border-line bg-surface px-4 pb-6"
          >
            {viewMode !== 'preview' && <Palette />}
          </aside>

          <main className="min-h-0 min-w-0">
            {viewMode === 'edit' && <Canvas />}
            {viewMode === 'preview' && <PreviewPane />}
            {viewMode === 'split' && (
              <div className="grid h-full grid-cols-2 divide-x divide-line">
                <Canvas />
                <PreviewPane />
              </div>
            )}
          </main>

          <aside
            aria-label="Inspector"
            className="min-h-0 overflow-hidden border-l border-line bg-surface"
          >
            {viewMode !== 'preview' && <Inspector />}
          </aside>
        </div>
      </EditorDnd>
      <Toaster
        theme={theme}
        position="bottom-center"
        toastOptions={{
          className: '!rounded-xl !border-line !bg-surface !text-ink !shadow-float !font-sans',
        }}
      />
    </div>
  )
}
