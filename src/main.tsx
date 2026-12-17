import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { useEditorStore } from './store/editorStore'
import { loadInitialState, startAutosave } from './store/persistence'
import { startVersionTracking } from './store/versions'

// Load saved work (or the sample file) before the first render, then start autosaving.
const initial = loadInitialState()
useEditorStore.getState().setTemplates(initial.templates, initial.issues)
useEditorStore.setState({
  activeId: initial.activeId,
  dirtyIds: initial.dirtyIds,
  theme: initial.theme,
})
useEditorStore.temporal.getState().clear() // loading isn't an undoable edit
document.documentElement.dataset.theme = initial.theme
startAutosave()
startVersionTracking()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
