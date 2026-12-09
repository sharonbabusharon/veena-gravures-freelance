import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ENQUIRY_STATUSES, FIELD_LABELS, type EnquiryFields } from '../../../shared/enquiry'
import { api, useApi, type ApiError } from './api'
import { useSession } from './session'
import {
  Button,
  ConfirmDialog,
  ErrorState,
  Loading,
  Panel,
  StatusSwatch,
  buttonClass,
  formatBytes,
  formatDateTime,
  formatWhen,
  statusLabel,
  useToast,
} from './ui'

type EnquiryEvent = { id: number; createdAt: string; kind: 'note' | 'status' | 'email'; text: string; userName: string | null }

type Enquiry = {
  reference: string
  createdAt: string
  status: string
  fields: EnquiryFields
  artwork: { name: string; type: string; size: number } | null
  emailStatus: 'pending' | 'sent' | 'failed' | 'skipped'
  emailError: string | null
  events: EnquiryEvent[]
}

export function EnquiryDetail() {
  const { reference = '' } = useParams()
  const location = useLocation()
  const back = `/admin${(location.state as { from?: string } | null)?.from ?? ''}`
  const { data, setData, error, reload } = useApi<Enquiry>(`/enquiries/${encodeURIComponent(reference)}`)

  return (
    <div className="space-y-7">
      <Link to={back} className="inline-flex items-center gap-2 text-[0.875rem] text-steel hover:text-ink">
        <span aria-hidden="true">←</span> All enquiries
      </Link>
      {error ? (
        <ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <EnquiryView enquiry={data} onChange={(e) => setData(e)} reload={reload} back={back} />
      )}
    </div>
  )
}

function EnquiryView({ enquiry, onChange, reload, back }: { enquiry: Enquiry; onChange: (e: Enquiry) => void; reload: () => Promise<void>; back: string }) {
  const f = enquiry.fields
  const subject = `Your enquiry ${enquiry.reference}: ${f.product}`
  const phoneHref = `tel:${f.phone.replace(/[^\d+]/g, '')}`

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-ink/12 pb-7">
        <div className="min-w-0">
          <p className="label text-steel">
            {enquiry.reference} · Received {formatDateTime(enquiry.createdAt)}
          </p>
          <h1 className="display mt-3 text-[2rem] leading-[1.05] break-words sm:text-[2.5rem]">{f.company}</h1>
          <p className="mt-2 text-steel">
            {f.contact}
            {f.businessType && ` · ${f.businessType}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={`mailto:${f.email}?subject=${encodeURIComponent(subject)}`} className={buttonClass('primary')}>
            Reply by email
          </a>
          {f.phone && (
            <a href={phoneHref} className={buttonClass('secondary')}>
              Call {f.phone}
            </a>
          )}
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="space-y-6">
          <Panel title="Requirement">
            <Details fields={f} keys={['product', 'quantity', 'frequency', 'colours', 'size', 'material']} />
          </Panel>
          {f.message && (
            <Panel title="Message">
              <p className="max-w-[68ch] leading-relaxed whitespace-pre-wrap">{f.message}</p>
            </Panel>
          )}
          {enquiry.artwork && (
            <Panel title="Artwork">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{enquiry.artwork.name}</p>
                  <p className="text-[0.8125rem] text-steel">{formatBytes(enquiry.artwork.size)}</p>
                </div>
                <a href={`/api/admin/enquiries/${encodeURIComponent(enquiry.reference)}/artwork`} download className={buttonClass('secondary', 'sm')}>
                  Download
                </a>
              </div>
            </Panel>
          )}
          <Panel title="Business">
            <Details
              fields={f}
              keys={['company', 'contact', 'email', 'phone', 'businessType', 'gst', 'location']}
              links={{ email: `mailto:${f.email}`, phone: phoneHref }}
            />
          </Panel>
        </div>

        <div className="space-y-6">
          <StatusPanel enquiry={enquiry} onChange={onChange} reload={reload} />
          <EmailPanel enquiry={enquiry} reload={reload} />
          <NotesPanel enquiry={enquiry} reload={reload} />
          <DeletePanel enquiry={enquiry} back={back} />
        </div>
      </div>
    </>
  )
}

function Details({ fields, keys, links = {} }: { fields: EnquiryFields; keys: (keyof EnquiryFields)[]; links?: Partial<Record<keyof EnquiryFields, string>> }) {
  return (
    <dl className="grid gap-x-8 sm:grid-cols-2">
      {keys.map((k) => {
        const value = String(fields[k] ?? '').trim()
        let content: ReactNode = value || <span className="text-steel/70">Not given</span>
        if (value && links[k]) {
          content = (
            <a href={links[k]} className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
              {value}
            </a>
          )
        }
        return (
          <div key={k} className="border-b border-ink/8 py-3">
            <dt className="text-[0.8125rem] text-steel">{FIELD_LABELS[k]}</dt>
            <dd className="mt-0.5 break-words">{content}</dd>
          </div>
        )
      })}
    </dl>
  )
}

function StatusPanel({ enquiry, onChange, reload }: { enquiry: Enquiry; onChange: (e: Enquiry) => void; reload: () => Promise<void> }) {
  const { newEnquiries, setNewEnquiries } = useSession()
  const toast = useToast()
  const [saving, setSaving] = useState<string | null>(null)

  async function choose(status: string) {
    if (status === enquiry.status || saving) return
    const previous = enquiry.status
    setSaving(status)
    onChange({ ...enquiry, status })
    try {
      await api(`/enquiries/${encodeURIComponent(enquiry.reference)}`, { method: 'PATCH', body: { status } })
      if (previous === 'new') setNewEnquiries(Math.max(0, newEnquiries - 1))
      if (status === 'new') setNewEnquiries(newEnquiries + 1)
      await reload()
    } catch (err) {
      onChange({ ...enquiry, status: previous })
      toast((err as ApiError).message, 'error')
    } finally {
      setSaving(null)
    }
  }

  return (
    <Panel title="Status">
      <fieldset>
        <legend className="sr-only">Status of this enquiry</legend>
        <div className="-m-1 grid grid-cols-2 gap-1">
          {ENQUIRY_STATUSES.map((s) => {
            const active = enquiry.status === s.value
            return (
              <label
                key={s.value}
                className={`flex cursor-pointer items-center gap-2.5 border px-3 py-2.5 text-[0.875rem] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-signal ${
                  active ? 'border-ink bg-ink font-semibold text-white' : 'border-ink/15 hover:border-ink/40'
                }`}
              >
                <input type="radio" name="status" value={s.value} checked={active} onChange={() => void choose(s.value)} className="sr-only" />
                <StatusSwatch status={s.value} className={active && s.value === 'spam' ? 'border-white' : ''} />
                {s.label}
                {saving === s.value && <span className="ml-auto h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
              </label>
            )
          })}
        </div>
      </fieldset>
      <p className="mt-4 text-[0.8125rem] leading-snug text-steel">New enquiries are counted in the menu until their status changes.</p>
    </Panel>
  )
}

function EmailPanel({ enquiry, reload }: { enquiry: Enquiry; reload: () => Promise<void> }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const text = {
    sent: 'Emailed to the sales team.',
    pending: 'Waiting to be emailed to the sales team.',
    failed: 'Could not be emailed to the sales team.',
    skipped: 'Not emailed: no sales address is set up on the server.',
  }[enquiry.emailStatus]

  async function resend() {
    setBusy(true)
    try {
      const r = await api<{ message: string }>(`/enquiries/${encodeURIComponent(enquiry.reference)}/resend`, { method: 'POST' })
      toast(r.message)
    } catch (err) {
      toast((err as ApiError).message, 'error')
    } finally {
      setBusy(false)
      void reload()
    }
  }

  return (
    <Panel title="Email">
      <p className={enquiry.emailStatus === 'failed' ? 'font-semibold text-signal-deep' : ''}>{text}</p>
      {enquiry.emailStatus === 'failed' && enquiry.emailError && (
        <p className="mt-1 text-[0.8125rem] break-words text-steel">{enquiry.emailError}</p>
      )}
      <Button size="sm" className="mt-4" busy={busy} onClick={() => void resend()}>
        {enquiry.emailStatus === 'sent' ? 'Send to sales again' : 'Try sending again'}
      </Button>
    </Panel>
  )
}

function NotesPanel({ enquiry, reload }: { enquiry: Enquiry; reload: () => Promise<void> }) {
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    setBusy(true)
    try {
      await api(`/enquiries/${encodeURIComponent(enquiry.reference)}/notes`, { method: 'POST', body: { text } })
      setText('')
      await reload()
    } catch (err) {
      toast((err as ApiError).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Notes and history">
      <form onSubmit={add}>
        <label htmlFor="note" className="sr-only">
          Add a note
        </label>
        <textarea
          id="note"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a note for the team: a call, a sample sent, the price quoted"
          className="field-sizing-content min-h-[5rem] w-full border border-ink/20 bg-sheet px-3.5 py-2.5 text-[0.9375rem] leading-relaxed placeholder:text-steel/70 hover:border-ink/40 focus:border-ink focus-visible:outline-offset-0"
        />
        <Button type="submit" size="sm" variant="primary" className="mt-3" busy={busy} disabled={!text.trim()}>
          Add note
        </Button>
      </form>
      <ol className="mt-6 space-y-4 border-t border-ink/10 pt-5">
        {enquiry.events.map((ev) => (
          <li key={ev.id} className="text-[0.875rem]">
            <p className="text-[0.75rem] text-steel">
              {ev.userName ?? 'Website'} · <time dateTime={ev.createdAt} title={formatDateTime(ev.createdAt)}>{formatWhen(ev.createdAt)}</time>
            </p>
            {ev.kind === 'note' ? (
              <p className="mt-1 border-l-2 border-plate-c bg-film px-3 py-2 leading-relaxed whitespace-pre-wrap">{ev.text}</p>
            ) : (
              <p className="mt-0.5 text-steel">{ev.text}</p>
            )}
          </li>
        ))}
        {enquiry.events.length === 0 && <li className="text-[0.875rem] text-steel">Nothing recorded yet.</li>}
      </ol>
    </Panel>
  )
}

function DeletePanel({ enquiry, back }: { enquiry: Enquiry; back: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { newEnquiries, setNewEnquiries } = useSession()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  async function remove() {
    setBusy(true)
    try {
      await api(`/enquiries/${encodeURIComponent(enquiry.reference)}`, { method: 'DELETE' })
      if (enquiry.status === 'new') setNewEnquiries(Math.max(0, newEnquiries - 1))
      toast(`Enquiry ${enquiry.reference} deleted.`)
      navigate(back)
    } catch (err) {
      toast((err as ApiError).message, 'error')
      setBusy(false)
    }
  }

  return (
    <div className="px-1">
      <button type="button" onClick={() => setOpen(true)} className="text-[0.8125rem] text-steel underline underline-offset-4 hover:text-signal-deep">
        Delete this enquiry
      </button>
      <ConfirmDialog
        open={open}
        title="Delete this enquiry?"
        confirmLabel="Delete for good"
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => setOpen(false)}
      >
        {enquiry.reference} from {enquiry.fields.company}, its attachment and its notes will be removed permanently. This cannot be
        undone. To keep it but hide it from the main list, set its status to {statusLabel('spam')} instead.
      </ConfirmDialog>
    </div>
  )
}
