import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Link, type LinkProps } from 'react-router'
import { ENQUIRY_STATUSES, type EnquiryStatus } from '../../../shared/enquiry'
import type { ApiError } from './api'

// ---- Formatting ------------------------------------------------------------

const IST = 'Asia/Kolkata'

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { timeZone: IST, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

/** "12 min ago", "Yesterday, 4:10 pm", or a date for anything older. */
export function formatWhen(iso: string): string {
  const then = new Date(iso)
  const minutes = Math.round((Date.now() - then.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: IST })
  const time = then.toLocaleTimeString('en-IN', { timeZone: IST, hour: 'numeric', minute: '2-digit' })
  if (day(then) === day(new Date())) return `Today, ${time}`
  if (day(then) === day(new Date(Date.now() - 86400000))) return `Yesterday, ${time}`
  return then.toLocaleDateString('en-IN', { timeZone: IST, day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} bytes`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

// ---- Layout ----------------------------------------------------------------

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-b border-ink/12 pb-7">
      <div className="min-w-0">
        {eyebrow && <p className="label text-steel">{eyebrow}</p>}
        <h1 className="display mt-3 text-[2rem] leading-[1.05] sm:text-[2.5rem]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  )
}

export function Panel({ title, children, className = '', actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`border border-ink/10 bg-sheet ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-4 border-b border-ink/10 px-5 py-3.5 sm:px-6">
          <h2 className="label text-ink">{title}</h2>
          {actions}
        </div>
      )}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

// ---- Buttons ---------------------------------------------------------------

type Variant = 'primary' | 'secondary' | 'ghost' | 'inverse' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-signal text-white hover:bg-signal-deep disabled:hover:bg-signal',
  secondary: 'border border-ink/25 bg-sheet text-ink hover:border-ink',
  ghost: 'text-ink hover:bg-ink/5',
  // For dark surfaces.
  inverse: 'text-film hover:bg-white/10',
  danger: 'border border-signal/40 bg-sheet text-signal-deep hover:border-signal hover:bg-signal hover:text-white',
}

export function buttonClass(variant: Variant = 'secondary', size: 'md' | 'sm' = 'md') {
  return `inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55 ${
    size === 'sm' ? 'h-9 px-3.5 text-[0.8125rem]' : 'h-11 px-5 text-[0.875rem]'
  } ${VARIANTS[variant]}`
}

export function Button({
  variant = 'secondary',
  size = 'md',
  busy = false,
  className = '',
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'md' | 'sm'; busy?: boolean }) {
  return (
    <button type="button" {...props} disabled={disabled || busy} aria-busy={busy || undefined} className={`${buttonClass(variant, size)} ${className}`}>
      {busy && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function ButtonLink({ variant = 'secondary', size = 'md', className = '', ...props }: LinkProps & { variant?: Variant; size?: 'md' | 'sm' }) {
  return <Link {...props} className={`${buttonClass(variant, size)} ${className}`} />
}

// ---- Form fields -----------------------------------------------------------

const inputClass =
  'w-full border border-ink/20 bg-sheet px-3.5 text-[0.9375rem] text-ink placeholder:text-steel/70 transition-colors hover:border-ink/40 focus:border-ink focus-visible:outline-offset-0 aria-[invalid=true]:border-signal'

type FieldProps = { label: string; hint?: ReactNode; error?: string; className?: string; optional?: boolean }

function FieldShell({ id, label, hint, error, className = '', optional, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-[0.875rem] font-semibold">
        {label}
        {optional && <span className="text-[0.75rem] font-normal text-steel">Optional</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-[0.8125rem] leading-snug text-steel">
          {hint}
        </p>
      )}
      <div className="mt-2">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[0.8125rem] text-signal-deep">
          {error}
        </p>
      )}
    </div>
  )
}

function describedBy(id: string, hint?: ReactNode, error?: string) {
  return [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined
}

export function TextInput({
  label,
  hint,
  error,
  className,
  optional,
  onValue,
  ...props
}: FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> & { onValue?: (v: string) => void }) {
  const id = useId()
  return (
    <FieldShell id={props.id ?? id} label={label} hint={hint} error={error} className={className} optional={optional}>
      <input
        id={props.id ?? id}
        {...props}
        onChange={(e) => (onValue ? onValue(e.target.value) : props.onChange?.(e))}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(props.id ?? id, hint, error)}
        className={`${inputClass} h-11`}
      />
    </FieldShell>
  )
}

export function TextArea({
  label,
  hint,
  error,
  className,
  optional,
  onValue,
  rows = 4,
  ...props
}: FieldProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> & { onValue?: (v: string) => void }) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className} optional={optional}>
      <textarea
        id={id}
        rows={rows}
        {...props}
        onChange={(e) => (onValue ? onValue(e.target.value) : props.onChange?.(e))}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`${inputClass} field-sizing-content min-h-[5.5rem] py-2.5 leading-relaxed`}
      />
    </FieldShell>
  )
}

export function SelectInput({
  label,
  hint,
  error,
  className,
  children,
  onValue,
  ...props
}: FieldProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> & { onValue?: (v: string) => void }) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <select
        id={id}
        {...props}
        onChange={(e) => (onValue ? onValue(e.target.value) : props.onChange?.(e))}
        aria-describedby={describedBy(id, hint, error)}
        className={`${inputClass} h-11 cursor-pointer`}
      >
        {children}
      </select>
    </FieldShell>
  )
}

export function Checkbox({ label, hint, checked, onValue }: { label: string; hint?: string; checked: boolean; onValue: (v: boolean) => void }) {
  const id = useId()
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onValue(e.target.checked)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 h-[1.125rem] w-[1.125rem] shrink-0 cursor-pointer accent-ink"
      />
      <div>
        <label htmlFor={id} className="cursor-pointer text-[0.9375rem] font-semibold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-[0.8125rem] text-steel">
            {hint}
          </p>
        )}
      </div>
    </div>
  )
}

/** Lines of text edited in one box, one item per line. */
export function linesToList(text: string): string[] {
  return text.split('\n').map((s) => s.trim()).filter(Boolean)
}

/** Paragraphs separated by a blank line. */
export function textToParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((s) => s.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean)
}

// ---- Status ----------------------------------------------------------------

// The pipeline runs through the press colours: red for a new enquiry, then
// yellow, cyan and the logo blue as it moves towards an order.
const STATUS_SWATCH: Record<EnquiryStatus, string> = {
  new: 'bg-signal',
  contacted: 'bg-plate-y',
  quoted: 'bg-plate-c',
  won: 'bg-indigo',
  lost: 'bg-steel-light',
  spam: 'border border-steel bg-transparent',
}

export function statusLabel(status: string): string {
  return ENQUIRY_STATUSES.find((s) => s.value === status)?.label ?? status
}

export function StatusSwatch({ status, className = '' }: { status: string; className?: string }) {
  return <span aria-hidden="true" className={`inline-block h-2.5 w-2.5 shrink-0 ${STATUS_SWATCH[status as EnquiryStatus] ?? 'bg-steel'} ${className}`} />
}

export function StatusChip({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-[0.8125rem] font-semibold">
      <StatusSwatch status={status} />
      {statusLabel(status)}
    </span>
  )
}

// ---- States ----------------------------------------------------------------

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-16 text-steel" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-r-transparent" aria-hidden="true" />
      {label}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: ApiError | Error; onRetry?: () => void }) {
  return (
    <div className="border-l-2 border-signal bg-sheet p-6" role="alert">
      <p className="font-semibold">{error.message}</p>
      {onRetry && (
        <Button size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function ProblemList({ message, problems, onClose }: { message: string; problems?: string[]; onClose?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [message, problems])
  return (
    <div ref={ref} tabIndex={-1} role="alert" className="border-l-2 border-signal bg-sheet p-5 outline-none">
      <div className="flex items-start justify-between gap-4">
        <p className="font-semibold">{message}</p>
        {onClose && (
          <button type="button" onClick={onClose} className="text-[0.8125rem] text-steel underline underline-offset-4 hover:text-ink">
            Dismiss
          </button>
        )}
      </div>
      {problems && problems.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[0.875rem]">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ---- Confirm dialog --------------------------------------------------------

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  const titleId = useId()
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onCancel()
      }}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] border-0 bg-sheet p-0 text-ink shadow-[0_30px_80px_-20px_rgba(14,20,51,0.45)] backdrop:bg-ink/55"
    >
      <div className="control-bar" />
      <div className="p-6 sm:p-7">
        <h2 id={titleId} className="display text-[1.6rem] leading-tight">
          {title}
        </h2>
        <div className="mt-3 text-[0.9375rem] text-steel">{children}</div>
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <Button onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onConfirm} busy={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}

// ---- Toasts ----------------------------------------------------------------

type Toast = { id: number; text: string; tone: 'ok' | 'error' }

const ToastContext = createContext<(text: string, tone?: Toast['tone']) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(1)
  const show = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = nextId.current++
    setToasts((t) => [...t, { id, text, tone }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => (
          <p
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 border-l-2 bg-ink px-4 py-3 text-[0.875rem] text-film shadow-lg ${
              t.tone === 'error' ? 'border-signal' : 'border-plate-c'
            }`}
          >
            {t.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
