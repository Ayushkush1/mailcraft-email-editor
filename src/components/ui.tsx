/**
 * Small UI primitives shared across the app. Kept in one file because each is a few lines;
 * they exist so every button, field and segmented control looks and behaves the same.
 */
import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  type ReactElement,
  forwardRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '../lib/cn'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-ink hover:brightness-110 active:brightness-95 shadow-sm',
  secondary: 'bg-surface text-ink border border-line hover:border-line-strong hover:bg-surface-2',
  ghost: 'text-ink-2 hover:bg-accent-soft hover:text-ink',
  danger: 'text-danger hover:bg-danger-soft',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-all duration-150 ease-calm',
        'disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-9 px-3.5 text-[14px]',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    />
  )
})

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: used for aria-label and the tooltip, so icon-only buttons are never unlabelled. */
  label: string
  active?: boolean
  tone?: 'default' | 'danger'
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, active, tone = 'default', className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      data-tip={label}
      aria-pressed={active}
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-150',
        'disabled:pointer-events-none disabled:opacity-35',
        tone === 'danger'
          ? 'text-muted hover:bg-danger-soft hover:text-danger'
          : active
            ? 'bg-accent-soft text-accent'
            : 'text-muted hover:bg-accent-soft hover:text-ink',
        className,
      )}
      {...rest}
    />
  )
})

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string; icon?: ReactNode }[]
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex rounded-xl bg-surface-2 p-1 ring-1 ring-line"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex h-7 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-all duration-150',
            value === o.value
              ? 'bg-surface text-ink shadow-sm ring-1 ring-line'
              : 'text-ink-2 hover:text-ink',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/**
 * A labelled form field. The label names the control and nothing else; the hint is linked
 * with aria-describedby, so a screen reader says "Headline, edit text" and then the hint,
 * instead of reading the hint as part of the name.
 */
export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: ReactNode
  /** One form control (input, textarea, select). It receives the id and aria-describedby. */
  children: ReactElement<{ id?: string; 'aria-describedby'?: string }>
}) {
  const id = useId()
  const hintId = `${id}-hint`
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-semibold text-ink-2">
        {label}
      </label>
      {cloneElement(children, { id, ...(hint ? { 'aria-describedby': hintId } : {}) })}
      {hint && (
        <p id={hintId} className="text-xs leading-relaxed text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

const inputBase =
  'w-full rounded-xl border border-line bg-surface px-3.5 text-[14px] text-ink placeholder:text-muted/70 ' +
  'transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/12'

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TextInput({ className, ...rest }, ref) {
    return <input ref={ref} className={cn(inputBase, 'h-10', className)} {...rest} />
  },
)

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function TextArea({ className, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(inputBase, 'min-h-24 resize-y py-2 leading-relaxed', className)}
      {...rest}
    />
  )
})

export function PanelTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex h-10 items-center justify-between">
      <h2 className="text-[13px] font-semibold text-ink">{children}</h2>
      {action}
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-6 justify-center rounded-md border border-b-2 border-line bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-ink-2">
      {children}
    </kbd>
  )
}

/**
 * Modal dialog built on the native <dialog> element: focus trapping, Escape to close and the
 * backdrop come from the browser, so we don't re-implement accessibility.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  width = 'max-w-2xl',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  width?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose() // click on backdrop
      }}
      className={cn(
        'm-auto w-[calc(100%-2rem)] rounded-3xl border border-line bg-surface p-0 text-ink shadow-float',
        'backdrop:bg-[rgb(20_21_31/0.38)] backdrop:backdrop-blur-[3px] open:animate-[dialog-in_260ms_var(--ease-calm)]',
        width,
      )}
    >
      {open && (
        <div className="p-7">
          <h2 className="font-display text-[22px] font-semibold tracking-tight text-ink">
            {title}
          </h2>
          {description && <p className="mt-1 text-[14px] text-muted">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
      )}
    </dialog>
  )
}
