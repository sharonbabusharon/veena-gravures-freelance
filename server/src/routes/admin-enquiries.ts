import { existsSync } from 'node:fs'
import { unlink } from 'node:fs/promises'
import { Router, type Request } from 'express'
import { ENQUIRY_STATUSES, FIELD_LABELS, isEnquiryStatus, type EnquiryFields } from '../../../shared/enquiry.ts'
import { addEnquiryEvent, db } from '../db.ts'
import { sendSalesEmail } from '../lib/enquiry-mail.ts'
import { artworkPath } from '../lib/files.ts'

export const adminEnquiries = Router()

type EnquiryRow = {
  id: number
  reference: string
  created_at: string
  status: string
  fields: string
  artwork_name: string | null
  artwork_file: string | null
  artwork_type: string | null
  artwork_size: number | null
  email_status: string
  email_error: string | null
}

const PAGE_SIZE = 25

// ---- Filtering -------------------------------------------------------------

/**
 * "all" shows everything except spam. Search covers the reference and the
 * main contact and requirement fields.
 */
function whereClause(req: Request): { sql: string; params: string[] } {
  const status = typeof req.query.status === 'string' ? req.query.status : 'all'
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : ''
  const clauses: string[] = []
  const params: string[] = []
  if (isEnquiryStatus(status)) {
    clauses.push('status = ?')
    params.push(status)
  } else {
    clauses.push(`status != 'spam'`)
  }
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
    const searchable = ['reference', ...['company', 'contact', 'email', 'phone', 'product', 'location', 'gst'].map((f) => `json_extract(fields, '$.${f}')`)]
    clauses.push(`(${searchable.map((col) => `${col} LIKE ? ESCAPE '\\'`).join(' OR ')})`)
    params.push(...searchable.map(() => like))
  }
  return { sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params }
}

function summary(row: EnquiryRow) {
  const f = JSON.parse(row.fields) as EnquiryFields
  return {
    reference: row.reference,
    createdAt: row.created_at,
    status: row.status,
    company: f.company,
    contact: f.contact,
    product: f.product,
    quantity: f.quantity,
    location: f.location,
    hasArtwork: Boolean(row.artwork_file),
    emailStatus: row.email_status,
  }
}

function findEnquiry(reference: string): EnquiryRow | undefined {
  return db.prepare('SELECT * FROM enquiries WHERE reference = ?').get(reference) as EnquiryRow | undefined
}

// ---- List and export -------------------------------------------------------

adminEnquiries.get('/', (req, res) => {
  const { sql, params } = whereClause(req)
  const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM enquiries ${sql}`).get(...params) as { n: number }).n
  const rows = db
    .prepare(`SELECT * FROM enquiries ${sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, PAGE_SIZE, (page - 1) * PAGE_SIZE) as EnquiryRow[]

  const counts = Object.fromEntries(ENQUIRY_STATUSES.map((s) => [s.value, 0])) as Record<string, number>
  for (const r of db.prepare('SELECT status, COUNT(*) AS n FROM enquiries GROUP BY status').all() as { status: string; n: number }[]) {
    counts[r.status] = r.n
  }
  counts.all = Object.entries(counts).reduce((sum, [k, n]) => (k === 'spam' ? sum : sum + n), 0)

  res.set('Cache-Control', 'no-store').json({ items: rows.map(summary), total, page, pageSize: PAGE_SIZE, counts })
})

/** A spreadsheet cell, protected against formulas being run when opened in Excel. */
function csvCell(value: unknown): string {
  let v = value == null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`
  return `"${v.replace(/"/g, '""')}"`
}

const CSV_FIELDS: (keyof EnquiryFields)[] = [
  'company', 'contact', 'email', 'phone', 'businessType', 'gst', 'location',
  'product', 'quantity', 'frequency', 'colours', 'size', 'material', 'message',
]

adminEnquiries.get('/export.csv', (req, res) => {
  const { sql, params } = whereClause(req)
  const rows = db.prepare(`SELECT * FROM enquiries ${sql} ORDER BY created_at DESC`).all(...params) as EnquiryRow[]
  const label = (status: string) => ENQUIRY_STATUSES.find((s) => s.value === status)?.label ?? status
  const header = ['Reference', 'Received (IST)', 'Status', ...CSV_FIELDS.map((k) => FIELD_LABELS[k]), 'Attachment']
  const lines = rows.map((r) => {
    const f = JSON.parse(r.fields) as EnquiryFields
    const received = new Date(r.created_at).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', dateStyle: 'short', timeStyle: 'short' })
    return [r.reference, received, label(r.status), ...CSV_FIELDS.map((k) => f[k]), r.artwork_name ?? ''].map(csvCell).join(',')
  })
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="enquiries-${date}.csv"`,
    'Cache-Control': 'no-store',
  })
  // The byte-order mark makes Excel read the file as UTF-8.
  res.send(`\uFEFF${[header.map(csvCell).join(','), ...lines].join('\r\n')}\r\n`)
})

// ---- One enquiry -----------------------------------------------------------

adminEnquiries.get('/:reference', (req, res) => {
  const row = findEnquiry(req.params.reference)
  if (!row) {
    res.status(404).json({ message: 'This enquiry does not exist or has been deleted.' })
    return
  }
  const events = db
    .prepare('SELECT id, created_at AS createdAt, kind, text, user_name AS userName FROM enquiry_events WHERE enquiry_id = ? ORDER BY id DESC')
    .all(row.id)
  res.set('Cache-Control', 'no-store').json({
    reference: row.reference,
    createdAt: row.created_at,
    status: row.status,
    fields: JSON.parse(row.fields),
    artwork: row.artwork_file ? { name: row.artwork_name, type: row.artwork_type, size: row.artwork_size } : null,
    emailStatus: row.email_status,
    emailError: row.email_error,
    events,
  })
})

adminEnquiries.patch('/:reference', (req, res) => {
  const row = findEnquiry(req.params.reference)
  const status = req.body?.status
  if (!row) {
    res.status(404).json({ message: 'This enquiry does not exist or has been deleted.' })
    return
  }
  if (!isEnquiryStatus(status)) {
    res.status(400).json({ message: 'Choose a status from the list.' })
    return
  }
  if (status !== row.status) {
    db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(status, row.id)
    const label = (s: string) => ENQUIRY_STATUSES.find((x) => x.value === s)?.label ?? s
    addEnquiryEvent(row.reference, 'status', `Status changed from ${label(row.status)} to ${label(status)}.`, req.user!.name)
  }
  res.json({ status })
})

adminEnquiries.post('/:reference/notes', (req, res) => {
  const row = findEnquiry(req.params.reference)
  const text = typeof req.body?.text === 'string' ? req.body.text.replace(/\r\n?/g, '\n').trim() : ''
  if (!row) {
    res.status(404).json({ message: 'This enquiry does not exist or has been deleted.' })
    return
  }
  if (!text || text.length > 4000) {
    res.status(400).json({ message: text ? 'Keep the note to 4,000 characters or fewer.' : 'Write a note first.' })
    return
  }
  addEnquiryEvent(row.reference, 'note', text, req.user!.name)
  res.status(201).json({ ok: true })
})

adminEnquiries.post('/:reference/resend', async (req, res) => {
  const row = findEnquiry(req.params.reference)
  if (!row) {
    res.status(404).json({ message: 'This enquiry does not exist or has been deleted.' })
    return
  }
  const artwork = row.artwork_file ? { name: row.artwork_name!, file: row.artwork_file, type: row.artwork_type! } : null
  const sent = await sendSalesEmail(
    { reference: row.reference, fields: JSON.parse(row.fields), artworkName: row.artwork_name, receivedAt: new Date(row.created_at) },
    artwork,
    req.user!.name,
  )
  const updated = findEnquiry(row.reference)!
  res.status(sent ? 200 : 502).json({
    message: sent ? 'Sent to the sales team.' : `The email could not be sent: ${updated.email_error ?? 'unknown error'}`,
    emailStatus: updated.email_status,
    emailError: updated.email_error,
  })
})

adminEnquiries.delete('/:reference', async (req, res) => {
  const row = findEnquiry(req.params.reference)
  if (!row) {
    res.status(204).end()
    return
  }
  db.prepare('DELETE FROM enquiries WHERE id = ?').run(row.id)
  if (row.artwork_file) await unlink(artworkPath(row.artwork_file)).catch(() => {})
  console.info(`Enquiry ${row.reference} deleted by user ${req.user!.id}.`)
  res.status(204).end()
})

adminEnquiries.get('/:reference/artwork', (req, res) => {
  const row = findEnquiry(req.params.reference)
  const file = row?.artwork_file ? artworkPath(row.artwork_file) : null
  if (!row || !file || !existsSync(file)) {
    res.status(404).json({ message: 'The attachment is no longer available.' })
    return
  }
  res.set({ 'Cache-Control': 'private, no-store', 'Content-Type': row.artwork_type ?? 'application/octet-stream' })
  // Always a download, never shown in the browser, whatever the file contains.
  res.download(file, row.artwork_name ?? 'artwork', { headers: { 'Content-Security-Policy': "default-src 'none'; sandbox" } })
})
