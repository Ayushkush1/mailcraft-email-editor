/**
 * CodeMirror 6, themed with our design tokens so it feels part of the app in light and dark.
 * Lighter than Monaco and easy to theme; HTML and CSS language support only.
 */
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { EditorView } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import CodeMirror from '@uiw/react-codemirror'
import { useMemo } from 'react'

const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '13px', backgroundColor: 'var(--surface)', color: 'var(--ink)' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.7' },
  '.cm-content': { padding: '16px 0', caretColor: 'var(--accent)' },
  '.cm-gutters': {
    backgroundColor: 'var(--surface)',
    color: 'var(--muted)',
    border: 'none',
    paddingLeft: '8px',
  },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--accent) 5%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--accent)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-cursor': { borderLeftColor: 'var(--accent)', borderLeftWidth: '2px' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 22%, transparent) !important',
  },
  '.cm-matchingBracket': { backgroundColor: 'var(--accent-soft)', outline: 'none' },
  '.cm-foldGutter span': { color: 'var(--muted)' },
  '.cm-tooltip': {
    border: '1px solid var(--line)',
    backgroundColor: 'var(--surface)',
    borderRadius: '10px',
  },
  '.cm-tooltip-autocomplete ul li[aria-selected]': {
    backgroundColor: 'var(--accent-soft)',
    color: 'var(--ink)',
  },
})

/** Syntax colours from the same palette: ink, violet accent, stamp amber, a calm green. */
const highlight = HighlightStyle.define([
  { tag: [t.tagName, t.definitionKeyword], color: 'var(--accent)', fontWeight: '600' },
  { tag: [t.attributeName, t.propertyName], color: 'var(--ink-2)' },
  { tag: [t.attributeValue, t.string], color: 'var(--good)' },
  { tag: [t.number, t.unit, t.color, t.atom, t.keyword], color: 'var(--stamp)' },
  { tag: [t.comment], color: 'var(--muted)', fontStyle: 'italic' },
  { tag: [t.angleBracket, t.punctuation, t.bracket], color: 'var(--muted)' },
  { tag: [t.className], color: 'var(--accent)' },
])

export function CodeEditor({
  language,
  value,
  onChange,
  onFocusChange,
  label,
}: {
  language: 'html' | 'css'
  value: string
  onChange: (value: string) => void
  onFocusChange?: (focused: boolean) => void
  label: string
}) {
  const extensions = useMemo(
    () => [
      language === 'html' ? html({ autoCloseTags: true }) : css(),
      syntaxHighlighting(highlight),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': label }),
      EditorView.domEventHandlers({
        focus: () => onFocusChange?.(true),
        blur: () => onFocusChange?.(false),
      }),
    ],
    [language, label, onFocusChange],
  )
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme={theme}
      height="100%"
      className="h-full"
      basicSetup={{
        highlightActiveLine: true,
        foldGutter: true,
        autocompletion: true,
        syntaxHighlighting: false,
      }}
    />
  )
}
