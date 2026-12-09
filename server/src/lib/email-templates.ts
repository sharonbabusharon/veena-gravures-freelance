import { FIELD_LABELS, type EnquiryFields } from '../../../shared/enquiry.ts'
import { allContent } from './content.ts'

const INK = '#0E1433'
const SIGNAL = '#E31E26'
const FILM = '#EEF0F3'
const STEEL = '#586074'
/** The company name as set in the admin panel. */
const company = () => allContent().settings.value.brandName

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Multi-line text, escaped, with line breaks kept. */
function escLines(value: string): string {
  return esc(value).replace(/\r?\n/g, '<br>')
}

// The order fields appear in, grouped as on the form.
const BUSINESS: (keyof EnquiryFields)[] = ['company', 'contact', 'email', 'phone', 'businessType', 'gst', 'location']
const REQUIREMENT: (keyof EnquiryFields)[] = ['product', 'quantity', 'frequency', 'colours', 'size', 'material']

function rows(fields: EnquiryFields, keys: (keyof EnquiryFields)[]): string {
  return keys
    .filter((k) => String(fields[k]).trim())
    .map((k) => {
      let value = esc(String(fields[k]))
      if (k === 'email') value = `<a href="mailto:${value}" style="color:${INK}">${value}</a>`
      if (k === 'phone') value = `<a href="tel:${value.replace(/[^\d+]/g, '')}" style="color:${INK}">${value}</a>`
      return `<tr>
        <td style="padding:10px 16px 10px 0;border-bottom:1px solid #dfe2e8;color:${STEEL};font-size:13px;width:38%;vertical-align:top">${FIELD_LABELS[k]}</td>
        <td style="padding:10px 0;border-bottom:1px solid #dfe2e8;color:${INK};font-size:15px;vertical-align:top">${value}</td>
      </tr>`
    })
    .join('')
}

function section(title: string, body: string): string {
  return `<tr><td style="padding:28px 32px 0">
    <p style="margin:0 0 8px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${STEEL}">${title}</p>
    ${body}
  </td></tr>`
}

function shell(preheader: string, heading: string, inner: string): string {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:${FILM};font-family:Arial,Helvetica,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${FILM};padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff">
  <tr><td style="background:${INK};padding:26px 32px">
    <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#a7aec0">${esc(company())}</p>
    <p style="margin:10px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;color:#ffffff">${heading}</p>
  </td></tr>
  <tr><td style="font-size:0;line-height:0;height:5px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="height:5px;background:#00A0E3"></td><td style="height:5px;background:#E6007E"></td>
      <td style="height:5px;background:#FFD400"></td><td style="height:5px;background:#2E3192"></td>
      <td style="height:5px;background:${SIGNAL}"></td>
    </tr></table>
  </td></tr>
  ${inner}
  <tr><td style="padding:32px;color:${STEEL};font-size:12px;line-height:1.6">${esc(company())} · Rotogravure printing and flexible packaging</td></tr>
</table>
</td></tr></table>
</body></html>`
}

export type EnquiryForEmail = {
  reference: string
  fields: EnquiryFields
  artworkName: string | null
  receivedAt: Date
}

/** The notification the sales team receives. Replying goes to the customer. */
export function salesEmail(e: EnquiryForEmail) {
  const f = e.fields
  const when = e.receivedAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
  const subject = `Quotation enquiry ${e.reference}: ${f.company} · ${f.product} · ${f.quantity}`

  const message = f.message.trim()
    ? section('Message', `<p style="margin:0;color:${INK};font-size:15px;line-height:1.6">${escLines(f.message)}</p>`)
    : ''
  const artwork = e.artworkName
    ? section('Attachment', `<p style="margin:0;color:${INK};font-size:15px">${esc(e.artworkName)} (attached)</p>`)
    : ''

  const html = shell(
    `${f.company} enquired about ${f.product}`,
    `New quotation enquiry`,
    `<tr><td style="padding:28px 32px 0">
      <p style="margin:0;font-size:15px;color:${INK}">Reference <strong>${e.reference}</strong> · received ${esc(when)} IST</p>
      <p style="margin:8px 0 0;font-size:14px;color:${STEEL}">Reply to this email to answer ${esc(f.contact)} directly.</p>
    </td></tr>
    ${section('Business', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows(f, BUSINESS)}</table>`)}
    ${section('Requirement', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows(f, REQUIREMENT)}</table>`)}
    ${message}
    ${artwork}
    <tr><td style="padding:20px 32px 0;font-size:13px;color:${STEEL}">The sender confirmed this is a business requirement for bulk production.</td></tr>`,
  )

  const text = [
    `New quotation enquiry ${e.reference}`,
    `Received ${when} IST`,
    '',
    ...[...BUSINESS, ...REQUIREMENT].filter((k) => String(f[k]).trim()).map((k) => `${FIELD_LABELS[k]}: ${f[k]}`),
    '',
    f.message.trim() ? `Message:\n${f.message.trim()}\n` : '',
    e.artworkName ? `Attachment: ${e.artworkName}` : '',
    'The sender confirmed this is a business requirement for bulk production.',
  ]
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n')

  return { subject, html, text }
}

// Only fields chosen from fixed lists. The acknowledgement goes to an address
// the visitor typed, so it must never repeat their free text: otherwise the
// form could be used to send someone else's message to any inbox.
const ACK_FIELDS: (keyof EnquiryFields)[] = ['product', 'quantity', 'frequency', 'colours']

/** Confirmation sent to the person who enquired. */
export function acknowledgementEmail(e: EnquiryForEmail) {
  const f = e.fields
  const subject = `We have received your enquiry (${e.reference})`
  const html = shell(
    `Your reference is ${e.reference}`,
    `Thank you for your enquiry.`,
    `<tr><td style="padding:28px 32px 0;color:${INK};font-size:15px;line-height:1.6">
      <p style="margin:0">We have received your quotation enquiry for <strong>${esc(f.product)}</strong>. Our team will review the specification and volume and reply with a quotation.</p>
      <p style="margin:14px 0 0">Your reference is <strong>${e.reference}</strong>. Please quote it if you contact us about this enquiry.</p>
    </td></tr>
    ${section('Your enquiry', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows(f, ACK_FIELDS)}</table>`)}
    <tr><td style="padding:24px 32px 0;color:${STEEL};font-size:13px;line-height:1.6">
      ${esc(company())} supplies businesses in bulk production volumes. If you did not send this enquiry, you can ignore this email.
    </td></tr>`,
  )
  const text = [
    `We have received your quotation enquiry for ${f.product}. Our team will review the specification and volume and reply with a quotation.`,
    '',
    `Your reference is ${e.reference}. Please quote it if you contact us about this enquiry.`,
    '',
    ...ACK_FIELDS.filter((k) => String(f[k]).trim()).map((k) => `${FIELD_LABELS[k]}: ${f[k]}`),
    '',
    `If you did not send this enquiry, you can ignore this email.`,
    '',
    company(),
  ].join('\n')
  return { subject, html, text }
}
