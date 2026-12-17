/**
 * App header, deliberately quiet: template on the left, the journey in the middle,
 * history and theme on the right. Everything else lives in the step that needs it.
 */
import { Download, Moon, Redo2, Sun, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, IconButton } from '../../components/ui'
import { redo, undo, useEditorStore, useHistory } from '../../store/editorStore'
import { StepBar } from '../shell/StepBar'
import { TemplateSwitcher } from './TemplateSwitcher'

export function TopBar() {
  const theme = useEditorStore((s) => s.theme)
  const setTheme = useEditorStore((s) => s.setTheme)
  const canUndo = useHistory((h) => h.pastStates.length > 0)
  const canRedo = useHistory((h) => h.futureStates.length > 0)
  const setExportOpen = useEditorStore((s) => s.setExportOpen)

  return (
    <header className="relative z-30 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line bg-surface px-3 py-2 md:h-14 md:grid-cols-[1fr_auto_1fr] md:px-4 md:py-0">
      <div className="flex min-w-0 items-center gap-3">
        <Logo />
        <TemplateSwitcher />
        <SaveState />
      </div>

      <div className="order-last col-span-2 flex justify-center md:order-none md:col-span-1">
        <StepBar />
      </div>

      <div className="flex items-center justify-end gap-1">
        <IconButton label="Undo (⌘Z)" disabled={!canUndo} onClick={undo}>
          <Undo2 className="size-[18px]" />
        </IconButton>
        <IconButton label="Redo (⇧⌘Z)" disabled={!canRedo} onClick={redo}>
          <Redo2 className="size-[18px]" />
        </IconButton>
        <IconButton
          label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
        </IconButton>
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <Button
          variant="primary"
          onClick={() => setExportOpen(true)}
          data-tip="Download JSON or copy HTML (⇧⌘E)"
        >
          <Download className="size-4" />
          <span className="hidden sm:inline">Export</span>
        </Button>
      </div>
    </header>
  )
}

/** An envelope whose flap is the accent: the one bit of brand colour in the chrome. */
function Logo() {
  return (
    <span className="flex shrink-0 items-center gap-2" aria-label="Mailcraft">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect x="3" y="7" width="26" height="18" rx="5" fill="var(--ink)" />
        <path
          d="M5 10.5 16 18l11-7.5"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="hidden font-display text-[17px] font-bold tracking-tight text-ink xl:block">
        Mailcraft
      </span>
    </span>
  )
}

/** Small, calm status: "Saved" or "Edited", plus when autosave last ran. */
function SaveState() {
  const lastSavedAt = useEditorStore((s) => s.lastSavedAt)
  const dirty = useEditorStore((s) => (s.activeId ? s.dirtyIds.includes(s.activeId) : false))
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 15_000)
    return () => clearInterval(t)
  }, [])
  const label = dirty ? 'Edited, autosaved' : 'Saved'
  return (
    <span
      className="hidden items-center gap-1.5 text-[13px] whitespace-nowrap text-muted 2xl:flex"
      aria-live="polite"
      title={lastSavedAt ? `Autosaved ${new Date(lastSavedAt).toLocaleTimeString()}` : undefined}
    >
      <span
        className={dirty ? 'size-1.5 rounded-full bg-stamp' : 'size-1.5 rounded-full bg-good'}
      />
      {label}
    </span>
  )
}
