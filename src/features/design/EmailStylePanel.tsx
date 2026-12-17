/**
 * "Email style": the look of the whole email, without code. Shown on the right of the Design
 * screen whenever no block is selected.
 *
 * The controls have no state of their own: each one reads a value from the template's CSS and
 * writes it back with setDeclaration (core/cssEdit.ts). So the visual controls, the CSS code
 * editor, the canvas and the preview can never disagree. Dragging a slider is grouped into one
 * undo step (same 'styles' history group as typing in the CSS editor).
 */
import { Code2, Palette } from 'lucide-react'
import type { ReactNode } from 'react'
import { getDeclaration, setDeclaration, toHex } from '../../core/cssEdit'
import { Segmented } from '../../components/ui'
import { cn } from '../../lib/cn'
import { selectActiveTemplate, useEditorStore } from '../../store/editorStore'

interface CssTarget {
  selector: string
  property: string
}

/** Read a value from the active template's CSS, and a setter that writes it back. */
function useCss({ selector, property }: CssTarget): [string | null, (value: string) => void] {
  const css = useEditorStore((s) => selectActiveTemplate(s)?.styles ?? '')
  const setStyles = useEditorStore((s) => s.setStyles)
  const value = getDeclaration(css, selector, property)
  const set = (v: string) => {
    const current = selectActiveTemplate(useEditorStore.getState())?.styles ?? ''
    setStyles(setDeclaration(current, selector, property, v))
  }
  return [value, set]
}

/** Apply several declarations as one change (one undo step). */
function useApplyMany() {
  const setStyles = useEditorStore((s) => s.setStyles)
  return (changes: [string, string, string][]) => {
    let css = selectActiveTemplate(useEditorStore.getState())?.styles ?? ''
    for (const [selector, property, value] of changes)
      css = setDeclaration(css, selector, property, value)
    setStyles(css)
  }
}

const THEMES = [
  {
    name: 'Paper',
    bg: '#ffffff',
    head: '#1d1f33',
    text: '#4a4d63',
    button: '#1d1f33',
    buttonText: '#ffffff',
  },
  {
    name: 'Violet',
    bg: '#f4f3ff',
    head: '#2e2a8a',
    text: '#4b4870',
    button: '#5146e5',
    buttonText: '#ffffff',
  },
  {
    name: 'Sunrise',
    bg: '#fff7ee',
    head: '#7a3412',
    text: '#5c4636',
    button: '#e8590c',
    buttonText: '#ffffff',
  },
  {
    name: 'Forest',
    bg: '#f0f6f2',
    head: '#1e4d3a',
    text: '#3d5247',
    button: '#2f7d5b',
    buttonText: '#ffffff',
  },
  {
    name: 'Midnight',
    bg: '#14151f',
    head: '#ffffff',
    text: '#c3c6dc',
    button: '#918aff',
    buttonText: '#14151f',
  },
] as const

/** Fonts that render in every major email app (web fonts often don't). */
const FONTS = [
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Helvetica', value: "'Helvetica Neue', Helvetica, Arial, sans-serif" },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet', value: "'Trebuchet MS', Tahoma, sans-serif" },
  { label: 'Georgia', value: 'Georgia, Times, serif' },
  { label: 'Courier', value: "'Courier New', Courier, monospace" },
]

/**
 * `embedded`: inside the Design inspector, below the selected block (the inspector scrolls).
 * Otherwise a full-height panel with its own scroll area (small-screen bottom sheet).
 */
export function EmailStylePanel({ embedded = false }: { embedded?: boolean }) {
  const setDesignMode = useEditorStore((s) => s.setDesignMode)
  const applyMany = useApplyMany()

  return (
    <div className={embedded ? '' : 'flex h-full flex-col'}>
      <div
        className={cn(
          'flex items-center gap-3',
          embedded ? 'pb-4' : 'border-b border-line px-5 py-3',
        )}
      >
        <span className="flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <Palette className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[17px] font-semibold tracking-tight text-ink">
            Email style
          </p>
          <p className="text-[12px] text-muted">Applies to the whole email.</p>
        </div>
      </div>

      <div
        className={cn('space-y-5', !embedded && 'rise-in min-h-0 flex-1 overflow-y-auto px-5 py-4')}
      >
        <Section title="Start from a look">
          <div className="grid grid-cols-5 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.name}
                type="button"
                aria-label={`Apply the ${t.name} look`}
                data-tip={t.name}
                onClick={() =>
                  applyMany([
                    ['body', 'background', t.bg],
                    ['h1', 'color', t.head],
                    ['p', 'color', t.text],
                    ['a.button', 'background', t.button],
                    ['a.button', 'color', t.buttonText],
                  ])
                }
                className="group flex aspect-square flex-col justify-between overflow-hidden rounded-xl p-1.5 ring-1 ring-line transition-transform duration-200 ease-calm hover:-translate-y-0.5 hover:ring-accent/50"
                style={{ background: t.bg }}
              >
                <span className="h-1.5 w-3/4 rounded-full" style={{ background: t.head }} />
                <span
                  className="h-1 w-full rounded-full opacity-70"
                  style={{ background: t.text }}
                />
                <span
                  className="h-2.5 w-1/2 self-center rounded-[4px]"
                  style={{ background: t.button }}
                />
              </button>
            ))}
          </div>
        </Section>

        <Section title="Colours">
          <ColorRow
            label="Background"
            target={{ selector: 'body', property: 'background' }}
            fallback={{ selector: 'body', property: 'background-color' }}
          />
          <ColorRow label="Headlines" target={{ selector: 'h1', property: 'color' }} />
          <ColorRow label="Text" target={{ selector: 'p', property: 'color' }} />
          <ColorRow label="Button" target={{ selector: 'a.button', property: 'background' }} />
          <ColorRow label="Button text" target={{ selector: 'a.button', property: 'color' }} />
        </Section>

        <Section title="Text">
          <FontRow />
          <SliderRow
            label="Text size"
            target={{ selector: 'p', property: 'font-size' }}
            min={12}
            max={22}
            fallback={16}
          />
          <SliderRow
            label="Headline size"
            target={{ selector: 'h1', property: 'font-size' }}
            min={20}
            max={48}
            fallback={32}
          />
          <AlignRow />
        </Section>

        <Section title="Button">
          <SliderRow
            label="Roundness"
            target={{ selector: 'a.button', property: 'border-radius' }}
            min={0}
            max={28}
            fallback={5}
          />
        </Section>

        <button
          type="button"
          onClick={() => setDesignMode('code')}
          className="flex w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3.5 text-left ring-1 ring-line transition-colors hover:ring-accent/40"
        >
          <Code2 className="size-4 shrink-0 text-accent" />
          <span className="text-[13px] leading-snug text-ink-2">
            These settings write the template’s CSS.{' '}
            <span className="font-semibold text-accent">Open the code</span> to see or change it
            directly.
          </span>
        </button>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

function ColorRow({
  label,
  target,
  fallback,
}: {
  label: string
  target: CssTarget
  fallback?: CssTarget
}) {
  const [primary, set] = useCss(target)
  const [secondary] = useCss(fallback ?? target)
  const value = primary ?? secondary
  const hex = toHex(value)
  return (
    <div className="flex items-center gap-3">
      <label
        className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-xl ring-1 ring-line-strong transition-transform hover:scale-105"
        style={{ background: value ?? 'transparent' }}
      >
        {!value && (
          <span className="absolute inset-0 bg-[repeating-linear-gradient(45deg,var(--line)_0_4px,transparent_4px_8px)]" />
        )}
        <input
          type="color"
          aria-label={`${label} colour`}
          value={hex ?? '#000000'}
          onChange={(e) => set(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      <span className="flex-1 text-[14px] text-ink-2">{label}</span>
      <span
        className="max-w-32 truncate text-[12px] text-muted tabular-nums"
        title={value ?? 'Not set'}
      >
        {value ?? 'Not set'}
      </span>
    </div>
  )
}

function FontRow() {
  const [value, set] = useCss({ selector: 'body', property: 'font-family' })
  const known = FONTS.find(
    (f) =>
      value &&
      f.value
        .toLowerCase()
        .startsWith(value.replace(/['"]/g, '').split(',')[0]!.trim().toLowerCase()),
  )
  return (
    <label className="flex items-center gap-3">
      <span className="flex-1 text-[14px] text-ink-2">Font</span>
      <select
        value={known?.value ?? 'custom'}
        onChange={(e) => set(e.target.value)}
        className="h-9 w-40 rounded-xl border border-line bg-surface px-2.5 text-[13px] text-ink focus:border-accent focus:outline-none"
      >
        {!known && <option value="custom">{value ? 'Custom' : 'Email default'}</option>}
        {FONTS.map((f) => (
          <option key={f.label} value={f.value} style={{ fontFamily: f.value }}>
            {f.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function SliderRow({
  label,
  target,
  min,
  max,
  fallback,
}: {
  label: string
  target: CssTarget
  min: number
  max: number
  fallback: number
}) {
  const [value, set] = useCss(target)
  const n = value ? Number.parseFloat(value) : Number.NaN
  const current = Number.isFinite(n) && value?.trim().endsWith('px') ? n : fallback
  return (
    <label className="block">
      <span className="flex items-center justify-between text-[14px] text-ink-2">
        {label}
        <span className="text-[12px] text-muted tabular-nums">{current}px</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={current}
        onChange={(e) => set(`${e.target.value}px`)}
        className="mt-2 w-full accent-[var(--accent)]"
      />
    </label>
  )
}

function AlignRow() {
  const [h1, setH1] = useCss({ selector: 'h1', property: 'text-align' })
  const [, setP] = useCss({ selector: 'p', property: 'text-align' })
  const value = h1 === 'left' || h1 === 'start' ? 'left' : 'center'
  return (
    <div className="flex items-center gap-3">
      <span className="flex-1 text-[14px] text-ink-2">Alignment</span>
      <Segmented<'left' | 'center'>
        label="Text alignment"
        value={value}
        onChange={(v) => {
          setH1(v)
          setP(v)
        }}
        options={[
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Centre' },
        ]}
      />
    </div>
  )
}
