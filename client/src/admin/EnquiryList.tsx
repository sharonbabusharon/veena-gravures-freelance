import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { ENQUIRY_STATUSES } from '../../../shared/enquiry'
import { useApi } from './api'
import { useSession } from './session'
import { ErrorState, Loading, PageHeader, StatusChip, StatusSwatch, buttonClass, formatWhen } from './ui'

type Item = {
  reference: string
  createdAt: string
  status: string
  company: string
  contact: string
  product: string
  quantity: string
  location: string
  hasArtwork: boolean
  emailStatus: string
}

type ListResponse = { items: Item[]; total: number; page: number; pageSize: number; counts: Record<string, number> }

const TABS = [{ value: 'all', label: 'All' }, ...ENQUIRY_STATUSES]

export function EnquiryList() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const { setNewEnquiries } = useSession()
  const status = params.get('status') ?? 'all'
  const q = params.get('q') ?? ''
  const page = Number(params.get('page') ?? '1') || 1

  const query = new URLSearchParams({ status, ...(q ? { q } : {}), page: String(page) })
  const { data, error, loading, reload } = useApi<ListResponse>(`/enquiries?${query}`)

  useEffect(() => {
    if (data) setNewEnquiries(data.counts.new ?? 0)
  }, [data, setNewEnquiries])

  // The search box updates the address after a short pause in typing.
  const [search, setSearch] = useState(q)
  useEffect(() => setSearch(q), [q])
  useEffect(() => {
    if (search === q) return
    const t = window.setTimeout(() => update({ q: search || null, page: null }), 300)
    return () => window.clearTimeout(t)
  })

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    setParams(next, { replace: 'q' in changes })
  }

  const exportQuery = new URLSearchParams({ status, ...(q ? { q } : {}) })
  const from = data ? (data.page - 1) * data.pageSize + 1 : 0
  const to = data ? Math.min(data.total, data.page * data.pageSize) : 0
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Quotation requests" title="Enquiries">
        <a href={`/api/admin/enquiries/export.csv?${exportQuery}`} download className={buttonClass('secondary')}>
          Download spreadsheet
        </a>
      </PageHeader>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div role="tablist" aria-label="Filter by status" className="-mx-1 flex overflow-x-auto pb-1">
          {TABS.map((t) => {
            const active = status === t.value
            const count = data?.counts[t.value]
            return (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => update({ status: t.value === 'all' ? null : t.value, page: null })}
                className={`mx-1 flex shrink-0 items-center gap-2 border-b-2 px-2 py-2 text-[0.875rem] whitespace-nowrap transition-colors ${
                  active ? 'border-ink font-semibold text-ink' : 'border-transparent text-steel hover:text-ink'
                }`}
              >
                {t.value !== 'all' && <StatusSwatch status={t.value} />}
                {t.label}
                {count !== undefined && <span className={`tabular-nums ${active ? 'text-ink' : 'text-steel/80'}`}>{count}</span>}
              </button>
            )
          })}
        </div>
        <div className="w-full xl:w-80">
          <label htmlFor="enquiry-search" className="sr-only">
            Search enquiries
          </label>
          <input
            id="enquiry-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, name, email, reference"
            className="h-11 w-full border border-ink/20 bg-sheet px-3.5 text-[0.9375rem] placeholder:text-steel/70 hover:border-ink/40 focus:border-ink focus-visible:outline-offset-0"
          />
        </div>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <div className="border border-dashed border-ink/20 bg-sheet/60 px-6 py-16 text-center">
          {q || status !== 'all' ? (
            <>
              <p className="font-semibold">No enquiries match {q ? `“${q}”` : 'this filter'}.</p>
              <button type="button" onClick={() => update({ q: null, status: null, page: null })} className="mt-3 text-signal-deep underline underline-offset-4">
                Show all enquiries
              </button>
            </>
          ) : (
            <>
              <p className="font-semibold">No enquiries yet.</p>
              <p className="mx-auto mt-2 max-w-md text-steel">
                When a business sends the quotation form on the website, it appears here and is emailed to the sales team.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_8.5rem_7rem] gap-6 px-5 pb-2.5 md:grid">
            <p className="label text-steel">Company</p>
            <p className="label text-steel">Requirement</p>
            <p className="label text-steel">Received</p>
            <p className="label text-steel">Status</p>
          </div>
          <ul className="border-y border-ink/10 bg-sheet">
            {data.items.map((e) => (
              <li
                key={e.reference}
                className={`relative grid gap-x-6 gap-y-2 border-b border-ink/10 px-5 py-4 transition-colors last:border-b-0 hover:bg-film/70 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_8.5rem_7rem] md:items-center ${
                  e.status === 'new' ? 'shadow-[inset_3px_0_0_var(--color-signal)]' : ''
                }`}
              >
                <div className="min-w-0">
                  <Link
                    to={`/admin/enquiries/${e.reference}`}
                    state={{ from: location.search }}
                    className={`block truncate after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-signal ${
                      e.status === 'new' ? 'font-bold' : 'font-semibold'
                    }`}
                  >
                    {e.company}
                  </Link>
                  <p className="truncate text-[0.8125rem] text-steel">
                    {e.contact}
                    {e.location && ` · ${e.location}`}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="truncate">{e.product}</p>
                  <p className="flex flex-wrap items-center gap-x-3 text-[0.8125rem] text-steel">
                    <span>{e.quantity}</span>
                    {e.hasArtwork && <span className="text-ink">Artwork attached</span>}
                    {e.emailStatus === 'failed' && <span className="font-semibold text-signal-deep">Email failed</span>}
                  </p>
                </div>
                <p className="text-[0.8125rem] text-steel md:text-[0.875rem]">{formatWhen(e.createdAt)}</p>
                <div>
                  <StatusChip status={e.status} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-[0.875rem] text-steel">
            <p>
              Showing {from}–{to} of {data.total}
            </p>
            {pages > 1 && (
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} className={buttonClass('secondary', 'sm')}>
                  Newer
                </button>
                <button type="button" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })} className={buttonClass('secondary', 'sm')}>
                  Older
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
