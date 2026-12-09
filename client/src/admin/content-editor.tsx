import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useBeforeUnload, useBlocker, useSearchParams } from 'react-router'
import type { ContentKey, SiteContent } from '../../../shared/content'
import { api, useApi, type ApiError } from './api'
import { Button, ConfirmDialog, ErrorState, Loading, PageHeader, ProblemList, TextArea, formatWhen, useToast } from './ui'

type Entry<K extends ContentKey> = { value: SiteContent[K]; version: number; updatedAt: string; updatedBy: string | null }
type AllContent = { [K in ContentKey]: Entry<K> }

const clone = <T,>(v: T): T => structuredClone(v)
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Loads one section of the website content for editing. Changes stay in a
 * draft until saved; the server refuses a save if someone else saved the
 * section in the meantime.
 */
export function useContentSection<K extends ContentKey>(key: K) {
  const toast = useToast()
  const { data, error, reload } = useApi<AllContent>('/content')
  const [saved, setSaved] = useState<Entry<K> | null>(null)
  const [draft, setDraft] = useState<SiteContent[K] | null>(null)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<{ message: string; problems?: string[]; conflict?: boolean } | null>(null)

  useEffect(() => {
    if (!data) return
    setSaved(data[key])
    setDraft(clone(data[key].value))
    setProblem(null)
  }, [data, key])

  const dirty = draft !== null && saved !== null && !same(draft, saved.value)

  const save = useCallback(async () => {
    if (!draft || !saved) return
    setSaving(true)
    setProblem(null)
    try {
      const entry = await api<Entry<K>>(`/content/${key}`, { method: 'PUT', body: { value: draft, version: saved.version } })
      setSaved(entry)
      setDraft(clone(entry.value))
      toast('Saved. The website shows the changes from the next page load.')
    } catch (err) {
      const e = err as ApiError
      setProblem({ message: e.message, problems: e.problems, conflict: e.status === 409 })
    } finally {
      setSaving(false)
    }
  }, [draft, saved, key, toast])

  const discard = useCallback(() => {
    if (saved) setDraft(clone(saved.value))
    setProblem(null)
  }, [saved])

  const update = useCallback((fn: (d: SiteContent[K]) => void) => {
    setDraft((d) => {
      if (!d) return d
      const next = clone(d)
      fn(next)
      return next
    })
  }, [])

  return { draft, saved, dirty, saving, problem, setProblem, error, reload, save, discard, update }
}

type Section<K extends ContentKey> = ReturnType<typeof useContentSection<K>>

/** Page frame for every content editor: heading, save bar and unsaved-changes guard. */
export function EditorPage<K extends ContentKey>({
  section,
  title,
  intro,
  viewHref,
  children,
}: {
  section: Section<K>
  title: string
  intro: ReactNode
  viewHref?: string
  children: ReactNode
}) {
  const { draft, saved, dirty, saving, problem, setProblem, error, reload, save, discard } = section

  // Warn before leaving with unsaved changes, inside the panel or out of it.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)
  useBeforeUnload(
    useCallback(
      (e: BeforeUnloadEvent) => {
        if (dirty) e.preventDefault()
      },
      [dirty],
    ),
  )

  return (
    <div className="space-y-7 pb-28">
      <PageHeader eyebrow="Website content" title={title}>
        {viewHref && (
          <a href={viewHref} target="_blank" rel="noreferrer" className="text-[0.875rem] text-steel underline underline-offset-4 hover:text-ink">
            View on the website<span className="sr-only"> (opens in a new tab)</span> ↗
          </a>
        )}
      </PageHeader>
      <div className="max-w-[70ch] text-steel">{intro}</div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !draft ? (
        <Loading />
      ) : (
        <>
          {children}
          {saved && !dirty && (
            <p className="text-[0.8125rem] text-steel">
              {saved.updatedBy ? `Last saved ${formatWhen(saved.updatedAt).toLowerCase()} by ${saved.updatedBy}.` : 'Not edited yet: this is the content the site was built with.'}
            </p>
          )}
        </>
      )}

      {(dirty || problem) && (
        <div className="fixed inset-x-0 bottom-0 z-30 lg:left-[16.5rem]">
          <div className="mx-auto max-w-[76rem] px-5 pb-4 sm:px-8 lg:px-12">
            {problem && (
              <div className="mb-3 shadow-lg">
                <ProblemList message={problem.message} problems={problem.problems} onClose={() => setProblem(null)} />
                {problem.conflict && (
                  <div className="border-t border-ink/10 bg-sheet px-5 py-3">
                    <Button size="sm" onClick={() => void reload()}>
                      Load their version (your changes will be lost)
                    </Button>
                  </div>
                )}
              </div>
            )}
            {dirty && (
              <div className="flex flex-wrap items-center justify-between gap-4 bg-ink px-5 py-3.5 text-film shadow-[0_20px_50px_-15px_rgba(14,20,51,0.6)]" role="region" aria-label="Unsaved changes">
                <p className="flex items-center gap-3 text-[0.875rem]">
                  <span className="h-2 w-2 bg-plate-y" aria-hidden="true" />
                  You have unsaved changes.
                </p>
                <div className="flex gap-3">
                  <Button size="sm" variant="inverse" onClick={discard} disabled={saving}>
                    Discard
                  </Button>
                  <Button size="sm" variant="primary" busy={saving} onClick={() => void save()}>
                    Save changes
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Leave without saving?"
        confirmLabel="Leave and lose changes"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      >
        Your changes to {title.toLowerCase()} have not been saved.
      </ConfirmDialog>
    </div>
  )
}

/**
 * A text box whose value is stored in another shape (a list, paragraphs).
 * It keeps its own text so typing a new line or a blank line is not undone
 * as the value is re-read.
 */
export function ShapedTextArea<T>({
  value,
  format,
  parse,
  onChange,
  ...props
}: {
  value: T
  format: (v: T) => string
  parse: (text: string) => T
  onChange: (v: T) => void
  label: string
  hint?: ReactNode
  rows?: number
  error?: string
}) {
  const [text, setText] = useState(() => format(value))
  useEffect(() => {
    // Only replace the text when the value changed from outside (load, discard).
    setText((t) => (same(parse(t), value) ? t : format(value)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <TextArea
      {...props}
      value={text}
      onValue={(t) => {
        setText(t)
        onChange(parse(t))
      }}
    />
  )
}

export const lines = {
  format: (v: string[] | undefined) => (v ?? []).join('\n'),
  parse: (t: string) => t.split('\n').map((s) => s.trim()).filter(Boolean),
}

export const paragraphs = {
  format: (v: string[]) => v.join('\n\n'),
  parse: (t: string) => t.split(/\n\s*\n/).map((s) => s.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean),
}

/** The selected item of a list editor, kept in the address (?item=slug). */
export function useSelectedItem(ids: string[]) {
  const [params, setParams] = useSearchParams()
  const requested = params.get('item')
  const selected = requested && ids.includes(requested) ? requested : (ids[0] ?? null)
  const select = useCallback(
    (id: string) => {
      const next = new URLSearchParams(params)
      next.set('item', id)
      setParams(next, { replace: true })
    },
    [params, setParams],
  )
  return [selected, select] as const
}

/** Two-column editor: a list of items on the left, the selected item's fields on the right. */
export function MasterDetail({
  label,
  items,
  selected,
  onSelect,
  actions,
  children,
}: {
  label: string
  items: { id: string; title: string; note?: string; badge?: string }[]
  selected: string | null
  onSelect: (id: string) => void
  actions?: ReactNode
  children: ReactNode
}) {
  const current = useMemo(() => items.find((i) => i.id === selected), [items, selected])
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-8">
        {/* A dropdown on small screens, a list on large ones. */}
        <label className="block lg:hidden">
          <span className="text-[0.875rem] font-semibold">{label}</span>
          <select
            value={selected ?? ''}
            onChange={(e) => onSelect(e.target.value)}
            className="mt-2 h-11 w-full border border-ink/20 bg-sheet px-3 text-[0.9375rem]"
          >
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.title || 'Untitled'}
                {i.badge ? ` (${i.badge})` : ''}
              </option>
            ))}
          </select>
        </label>
        <nav aria-label={label} className="hidden border border-ink/10 bg-sheet lg:block">
          <p className="label border-b border-ink/10 px-4 py-3 text-steel">{label}</p>
          <ul className="max-h-[calc(100vh-14rem)] overflow-y-auto py-1">
            {items.map((i) => {
              const active = i.id === selected
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(i.id)}
                    aria-current={active ? 'true' : undefined}
                    className={`relative block w-full px-4 py-2.5 text-left transition-colors ${
                      active ? 'bg-film font-semibold before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-signal' : 'hover:bg-film/60'
                    }`}
                  >
                    <span className="block truncate text-[0.9375rem]">{i.title || 'Untitled'}</span>
                    {(i.note || i.badge) && (
                      <span className="mt-0.5 flex items-center gap-2 text-[0.75rem] font-normal text-steel">
                        {i.badge && <span className="border border-ink/25 px-1.5 text-[0.6875rem] tracking-wide text-ink uppercase">{i.badge}</span>}
                        <span className="truncate">{i.note}</span>
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
          {actions && <div className="border-t border-ink/10 p-3">{actions}</div>}
        </nav>
        {actions && <div className="mt-3 lg:hidden">{actions}</div>}
      </div>
      <div key={current?.id} className="min-w-0">
        {children}
      </div>
    </div>
  )
}

/** Move, and remove, controls for the selected item in an ordered list. */
export function ItemControls({
  index,
  count,
  onMove,
  onRemove,
  removeLabel,
}: {
  index: number
  count: number
  onMove: (to: number) => void
  onRemove: () => void
  removeLabel: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" disabled={index === 0} onClick={() => onMove(index - 1)}>
        Move up
      </Button>
      <Button size="sm" disabled={index === count - 1} onClick={() => onMove(index + 1)}>
        Move down
      </Button>
      <Button size="sm" variant="danger" onClick={onRemove}>
        {removeLabel}
      </Button>
    </div>
  )
}

export function moveItem<T>(list: T[], from: number, to: number) {
  const [item] = list.splice(from, 1)
  list.splice(to, 0, item)
}
