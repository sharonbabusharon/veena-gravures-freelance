// Client side of the quotation enquiry. Field rules live in /shared so the
// server applies exactly the same checks.

export {
  ARTWORK_EXTENSIONS,
  ARTWORK_MAX_MB,
  CUSTOM_FORMAT,
  colourOptions,
  emptyEnquiry,
  hasErrors,
  validateEnquiry,
  type EnquiryErrors,
  type EnquiryFields,
} from '../../../shared/enquiry'

import { ARTWORK_EXTENSIONS } from '../../../shared/enquiry'

export const ARTWORK_ACCEPT = ARTWORK_EXTENSIONS.map((ext) => `.${ext}`).join(',')

export type EnquiryResult =
  | { ok: true; reference: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> }

export async function submitEnquiry(data: FormData): Promise<EnquiryResult> {
  try {
    const res = await fetch('/api/enquiries', { method: 'POST', body: data, headers: { Accept: 'application/json' } })
    const body = (await res.json().catch(() => null)) as
      | { reference?: string; message?: string; errors?: Record<string, string> }
      | null
    if (res.ok && body?.reference) return { ok: true, reference: body.reference }
    return {
      ok: false,
      message: body?.message ?? 'Your enquiry could not be sent. Try again in a few minutes.',
      fieldErrors: body?.errors,
    }
  } catch {
    return { ok: false, message: 'Your enquiry could not be sent. Check your connection and try again.' }
  }
}
