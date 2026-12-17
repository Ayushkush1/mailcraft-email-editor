/**
 * Temporary shell for phase 1: proves the core layer works end to end in the browser.
 * Replaced by the real editor layout in the next phase.
 */
import { useMemo, useState } from 'react'
import sample from './data/user_templates.json'
import { parseTemplates } from './core/parse'
import { renderEmailDocument } from './core/render'

export default function App() {
  const { templates, issues } = useMemo(() => parseTemplates(sample), [])
  const [selectedId, setSelectedId] = useState(templates[0]?.id)
  const selected = templates.find((t) => t.id === selectedId)

  return (
    <div className="flex h-screen bg-[#F7F6F3] text-[#1F1E1C]">
      <aside className="w-72 overflow-y-auto border-r border-[#E7E4DE] bg-white p-4">
        <h1 className="mb-1 text-sm font-semibold">Mailcraft</h1>
        <p className="mb-4 text-xs text-[#8A8780]">
          {templates.length} templates loaded, {issues.length} issues
        </p>
        <ul className="space-y-1">
          {templates.map((t) => (
            <li key={t.id}>
              <button
                onClick={() => setSelectedId(t.id)}
                className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                  t.id === selectedId ? 'bg-[#E6EFEA]' : 'hover:bg-[#F7F6F3]'
                }`}
              >
                <span className="block font-medium">{t.meta.name}</span>
                <span className="text-xs text-[#8A8780]">
                  {t.blocks.length} blocks · {t.meta.status}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <main className="flex-1 p-6">
        {selected && (
          <iframe
            title="Email preview"
            sandbox="allow-same-origin"
            srcDoc={renderEmailDocument(selected.blocks, selected.styles, {
              variables: { firstName: 'Ayush' },
            })}
            className="h-full w-full rounded-xl border border-[#E7E4DE] bg-white"
          />
        )}
      </main>
    </div>
  )
}
