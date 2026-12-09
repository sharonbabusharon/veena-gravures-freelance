import { config } from '../config.ts'
import { addEnquiryEvent, setEmailStatus, type StoredArtwork } from '../db.ts'
import { acknowledgementEmail, salesEmail, type EnquiryForEmail } from './email-templates.ts'
import { artworkPath } from './files.ts'
import { sendMail } from './mailer.ts'

/** Emails an enquiry to the sales team and records the outcome. Returns whether it was sent. */
export async function sendSalesEmail(
  enquiry: EnquiryForEmail,
  artwork: Pick<StoredArtwork, 'name' | 'file' | 'type'> | null,
  byUser: string | null = null,
): Promise<boolean> {
  const { reference, fields } = enquiry
  if (!config.mail.salesTo.length) {
    setEmailStatus(reference, 'skipped', 'SALES_EMAIL is not set.')
    addEnquiryEvent(reference, 'email', 'Not emailed: no sales address is configured.', byUser)
    return false
  }
  try {
    const mail = salesEmail(enquiry)
    await sendMail({
      to: config.mail.salesTo,
      replyTo: { name: fields.contact, address: fields.email },
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      attachments: artwork ? [{ filename: artwork.name, path: artworkPath(artwork.file), contentType: artwork.type }] : [],
    })
    setEmailStatus(reference, 'sent')
    addEnquiryEvent(reference, 'email', `Emailed to the sales team (${config.mail.salesTo.join(', ')}).`, byUser)
    return true
  } catch (err) {
    const message = (err as Error).message
    console.error(`Sales email for ${reference} failed: ${message}`)
    setEmailStatus(reference, 'failed', message)
    addEnquiryEvent(reference, 'email', `Email to the sales team failed: ${message}`, byUser)
    return false
  }
}

export async function sendAcknowledgement(enquiry: EnquiryForEmail): Promise<void> {
  if (!config.mail.acknowledge) return
  try {
    const mail = acknowledgementEmail(enquiry)
    await sendMail({
      to: { name: '', address: enquiry.fields.email },
      replyTo: config.mail.salesTo[0],
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    })
    addEnquiryEvent(enquiry.reference, 'email', 'Acknowledgement sent to the customer.', null)
  } catch (err) {
    console.error(`Acknowledgement for ${enquiry.reference} failed: ${(err as Error).message}`)
  }
}
