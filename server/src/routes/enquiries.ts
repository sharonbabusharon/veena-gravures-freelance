import { randomInt } from 'node:crypto'
import { unlink } from 'node:fs/promises'
import { Router, type Request, type Response } from 'express'
import multer from 'multer'
import {
  ARTWORK_MAX_MB,
  emptyEnquiry,
  hasErrors,
  validateEnquiry,
  type EnquiryErrors,
  type EnquiryFields,
} from '../../../shared/enquiry.ts'
import { config } from '../config.ts'
import { addEnquiryEvent, countEnquiriesSince, insertEnquiry, referenceExists, type StoredArtwork } from '../db.ts'
import { productNames } from '../lib/content.ts'
import { sendAcknowledgement, sendSalesEmail } from '../lib/enquiry-mail.ts'
import { artworkPath, checkArtwork, cleanFileName, storeArtwork } from '../lib/files.ts'
import { hashIp, recordSubmission, underHourlyLimit } from '../lib/rate-limit.ts'

export const enquiries = Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: ARTWORK_MAX_MB * 1024 * 1024,
    files: 1,
    fields: 30,
    fieldSize: 16 * 1024,
    parts: 32,
  },
}).single('artwork')

const MESSAGES = {
  invalid: 'Some details need attention before the enquiry can be sent.',
  rateLimited:
    'Several enquiries have already been sent from this connection in the last hour. Wait an hour before sending another.',
  paused: 'Enquiries cannot be accepted through the website at the moment. Try again later today.',
  origin: 'This enquiry was not sent from the website.',
  failed: 'Your enquiry could not be sent because of a problem on our side. Try again in a few minutes.',
}

function parseForm(req: Request, res: Response): Promise<void> {
  return new Promise((resolve, reject) => upload(req, res, (err: unknown) => (err ? reject(err) : resolve())))
}

/** One text value from the form, with control characters removed. */
function text(value: unknown, multiline = false): string {
  if (typeof value !== 'string') return ''
  let v = value.normalize('NFC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
  v = multiline ? v.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n') : v.replace(/[\r\n\t]+/g, ' ')
  return v.trim()
}

function readFields(body: Record<string, unknown>): EnquiryFields {
  const fields = { ...emptyEnquiry }
  for (const key of Object.keys(emptyEnquiry) as (keyof EnquiryFields)[]) {
    if (key === 'confirm') continue
    fields[key] = text(body[key], key === 'message')
  }
  fields.gst = fields.gst.toUpperCase()
  fields.email = fields.email.toLowerCase()
  fields.confirm = body.confirm === 'yes'
  return fields
}

// Reference format VFP-YYYYMMDD-XXXX, dated in Indian time. The suffix leaves
// out letters and digits that are easy to confuse on the phone (0/O, 1/I/L).
const SUFFIX_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function newReference(): string {
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).replaceAll('-', '')
  for (;;) {
    let suffix = ''
    for (let i = 0; i < 4; i++) suffix += SUFFIX_CHARS[randomInt(SUFFIX_CHARS.length)]
    const reference = `VFP-${date}-${suffix}`
    if (!referenceExists(reference)) return reference
  }
}

function invalid(res: Response, errors: EnquiryErrors) {
  res.status(400).json({ message: MESSAGES.invalid, errors })
}

enquiries.post('/', async (req, res) => {
  // In production, only accept posts made from the site itself.
  if (config.isProduction && req.get('origin') !== config.origin) {
    res.status(403).json({ message: MESSAGES.origin })
    return
  }

  const ipHash = hashIp(req.ip ?? 'unknown')
  if (!underHourlyLimit(ipHash)) {
    res.status(429).json({ message: MESSAGES.rateLimited })
    return
  }

  try {
    await parseForm(req, res)
  } catch (err) {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') return invalid(res, { artwork: `Attach a file smaller than ${ARTWORK_MAX_MB} MB.` })
      if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT')
        return invalid(res, { artwork: 'Attach one file only.' })
      res.status(400).json({ message: MESSAGES.invalid })
      return
    }
    throw err
  }

  const body = (req.body ?? {}) as Record<string, unknown>

  // Automated submissions: the hidden field is filled in, or the form was
  // completed faster than a person could. They get an ordinary-looking reply so
  // the sender learns nothing, but nothing is stored or emailed.
  const elapsed = Number(body.elapsed_ms)
  if (text(body.website) || !Number.isFinite(elapsed) || elapsed < config.limits.minFillMs) {
    console.info('Discarded an enquiry that looked automated.')
    res.status(201).json({ reference: newReference() })
    return
  }

  const fields = readFields(body)
  // A file input left empty still arrives as a nameless, empty part.
  const file = req.file && (req.file.originalname || req.file.size > 0) ? req.file : null

  const errors = validateEnquiry(
    fields,
    productNames(),
    file ? { name: file.originalname, size: file.size } : null,
  )
  let checked: ReturnType<typeof checkArtwork> | null = null
  if (file && !errors.artwork) {
    if (file.size === 0) errors.artwork = 'The attached file is empty. Choose the file again.'
    else {
      checked = checkArtwork(file.originalname, file.buffer)
      if (!checked.ok) errors.artwork = 'The file does not look like a PDF, AI, EPS, JPG or PNG. Export it again and attach it.'
    }
  }
  if (hasErrors(errors)) return invalid(res, errors)

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  if (countEnquiriesSince(dayAgo) >= config.limits.perDay) {
    console.warn(`Daily enquiry limit of ${config.limits.perDay} reached; refusing new enquiries.`)
    res.status(503).json({ message: MESSAGES.paused })
    return
  }

  const reference = newReference()
  let artwork: StoredArtwork | null = null
  if (file && checked?.ok) {
    const stored = await storeArtwork(reference, checked.ext, file.buffer)
    artwork = { name: cleanFileName(file.originalname), file: stored, type: checked.detected.mime, size: file.size }
  }

  try {
    insertEnquiry({ reference, fields, artwork, ipHash })
  } catch (err) {
    if (artwork) await unlink(artworkPath(artwork.file)).catch(() => {})
    throw err
  }
  recordSubmission(ipHash)
  addEnquiryEvent(reference, 'status', 'Enquiry received through the website.', null)
  console.info(`Enquiry ${reference} stored.`)

  res.status(201).json({ reference })

  // The enquiry is safely stored, so email runs after the reply. A failure is
  // recorded against the enquiry and shown in the admin panel.
  const forEmail = { reference, fields, artworkName: artwork?.name ?? null, receivedAt: new Date() }
  void sendSalesEmail(forEmail, artwork).then(() => sendAcknowledgement(forEmail))
})
