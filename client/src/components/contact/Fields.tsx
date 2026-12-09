import type { ChangeEvent, ReactNode } from 'react'

const control =
  'w-full border-0 border-b bg-transparent px-0 py-3 text-[1.0625rem] text-ink placeholder:text-steel-light transition-colors focus:outline-none focus-visible:outline-none'

function borderFor(error?: string) {
  return error ? 'border-signal' : 'border-ink/25 hover:border-ink/50 focus:border-ink'
}

type Base = {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  className?: string
}

function Wrapper({ id, label, required, hint, error, className = '', children }: Base & { children: ReactNode }) {
  return (
    <div className={`group/field ${className}`}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-4 text-[0.9375rem] font-semibold">
        <span>
          {label}
          {required && (
            <span className="text-signal" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </span>
        {!required && <span className="text-[0.8125rem] font-normal text-steel-light">Optional</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-2 text-[0.875rem] text-steel">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[0.875rem] text-signal">
          {error}
        </p>
      )}
    </div>
  )
}

function describedBy(id: string, hint?: string, error?: string) {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}

export function TextField(
  props: Base & {
    value: string
    onChange: (v: string) => void
    type?: string
    autoComplete?: string
    placeholder?: string
    inputMode?: 'text' | 'tel' | 'email' | 'numeric'
  },
) {
  const { id, value, onChange, type = 'text', autoComplete, placeholder, inputMode, required, hint, error } = props
  return (
    <Wrapper {...props}>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        placeholder={placeholder}
        inputMode={inputMode}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        className={`${control} ${borderFor(error)}`}
      />
    </Wrapper>
  )
}

export function SelectField(
  props: Base & { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string },
) {
  const { id, value, onChange, options, placeholder = 'Choose one', required, hint, error } = props
  return (
    <Wrapper {...props}>
      <div className="relative">
        <select
          id={id}
          name={id}
          value={value}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          onChange={(e) => onChange(e.target.value)}
          className={`${control} ${borderFor(error)} cursor-pointer appearance-none pr-8 ${value ? '' : 'text-steel-light'}`}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((o) => (
            <option key={o} value={o} className="text-ink">
              {o}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 8"
          className="pointer-events-none absolute top-1/2 right-1 h-2 w-3 -translate-y-1/2 text-ink"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M1 1.5l5 5 5-5" />
        </svg>
      </div>
    </Wrapper>
  )
}

export function TextArea(props: Base & { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const { id, value, onChange, placeholder, hint, error } = props
  return (
    <Wrapper {...props}>
      <textarea
        id={id}
        name={id}
        value={value}
        rows={5}
        placeholder={placeholder}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(e) => onChange(e.target.value)}
        className={`${control} ${borderFor(error)} resize-y`}
      />
    </Wrapper>
  )
}

export function Fieldset({ legend, step, children }: { legend: string; step: number; children: ReactNode }) {
  return (
    <fieldset className="border-t border-ink pt-8">
      <legend className="float-left mb-8 flex w-full items-baseline gap-4">
        <span className="display text-[1.75rem] leading-none text-signal tabular-nums">{step}</span>
        <span className="display text-[1.75rem] leading-none">{legend}</span>
      </legend>
      <div className="clear-both grid gap-x-8 gap-y-8 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}
