import { AnimatePresence, m } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { businessTypes, moqLine, orderFrequencies, productBySlug, products, quantityBands } from '../../content/site'
import {
  ARTWORK_ACCEPT,
  ARTWORK_MAX_MB,
  CUSTOM_FORMAT,
  colourOptions,
  emptyEnquiry,
  hasErrors,
  submitEnquiry,
  validateEnquiry,
  type EnquiryErrors,
  type EnquiryFields,
} from '../../lib/enquiries'
import { ScrollTrigger } from '../../lib/gsap'
import { useLenis } from '../../lib/smooth-scroll'
import { Arrow } from '../ui/ButtonLink'
import { Fieldset, SelectField, TextArea, TextField } from './Fields'

const ease = [0.22, 1, 0.36, 1] as const

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; reference: string } | { kind: 'failed'; message: string }

export function QuoteForm() {
  const [params] = useSearchParams()
  const initialProduct = productBySlug(params.get('product') ?? undefined)?.name ?? ''

  const [values, setValues] = useState<EnquiryFields>({ ...emptyEnquiry, product: initialProduct })
  const [errors, setErrors] = useState<EnquiryErrors>({})
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [artwork, setArtwork] = useState<File | null>(null)
  const startedAt = useRef(Date.now())
  const summaryRef = useRef<HTMLDivElement>(null)
  const sentRef = useRef<HTMLDivElement>(null)
  const lenis = useLenis()

  // The confirmation replaces a long form, so the page gets much shorter and
  // the visitor would be left looking at the footer. Bring it into view.
  useEffect(() => {
    const el = sentRef.current
    if (status.kind !== 'sent' || !el) return
    el.focus({ preventScroll: true })
    ScrollTrigger.refresh()
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 140)
    if (lenis) {
      // Lenis still holds the old page height and position: re-measure and
      // start from where the browser actually is before animating.
      lenis.resize()
      lenis.scrollTo(window.scrollY, { immediate: true, force: true })
      lenis.scrollTo(top, { force: true })
    } else window.scrollTo({ top })
  }, [status.kind, lenis])

  const belowMinimum = useMemo(
    () => quantityBands.find((b) => b.label === values.quantity)?.belowMinimum === true,
    [values.quantity],
  )

  const set = <K extends keyof EnquiryFields>(key: K) => (value: EnquiryFields[K]) => {
    setValues((v) => ({ ...v, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (belowMinimum) return
    const found = validateEnquiry(
      values,
      products.map((p) => p.name),
      artwork ? { name: artwork.name, size: artwork.size } : null,
    )
    setErrors(found)
    if (hasErrors(found)) {
      window.setTimeout(() => summaryRef.current?.focus(), 0)
      return
    }
    const data = new FormData(event.currentTarget)
    data.set('confirm', 'yes')
    data.set('elapsed_ms', String(Date.now() - startedAt.current))
    setStatus({ kind: 'sending' })
    const result = await submitEnquiry(data)
    if (result.ok) {
      setStatus({ kind: 'sent', reference: result.reference })
      return
    }
    if (result.fieldErrors && Object.keys(result.fieldErrors).length) {
      setErrors(result.fieldErrors as EnquiryErrors)
      window.setTimeout(() => summaryRef.current?.focus(), 0)
    }
    setStatus({ kind: 'failed', message: result.message })
  }

  const errorList = Object.entries(errors).filter(([, msg]) => Boolean(msg)) as [string, string][]

  if (status.kind === 'sent') {
    return (
      <m.div
        ref={sentRef}
        tabIndex={-1}
        className="border-t border-ink pt-10 outline-none"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease }}
        role="status"
      >
        <p className="label text-steel">Enquiry received</p>
        <p className="display display-md mt-4 max-w-[18ch]">Thank you. Our team will review your requirement.</p>
        <p className="mt-6 text-lg text-steel">
          Your reference is <strong className="font-semibold text-ink">{status.reference}</strong>. Quote it if you
          contact us about this enquiry.
        </p>
      </m.div>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate encType="multipart/form-data" className="space-y-14">
      {errorList.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} className="border-l-2 border-signal bg-sheet p-6 outline-none" role="alert">
          <p className="font-semibold">Check {errorList.length === 1 ? 'one field' : `${errorList.length} fields`} before sending:</p>
          <ul className="mt-3 space-y-1 text-[0.9375rem]">
            {errorList.map(([key, msg]) => (
              <li key={key}>
                <a
                  href={`#${key}`}
                  className="text-signal underline underline-offset-4"
                  onClick={(e) => {
                    e.preventDefault()
                    document.getElementById(key)?.focus()
                  }}
                >
                  {msg}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Left empty by people; filled in by automated form spam. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <Fieldset step={1} legend="Your business">
        <TextField id="company" label="Company name" required autoComplete="organization" value={values.company} onChange={set('company')} error={errors.company} />
        <TextField id="contact" label="Contact person" required autoComplete="name" value={values.contact} onChange={set('contact')} error={errors.contact} />
        <TextField id="email" label="Business email" type="email" required autoComplete="email" inputMode="email" value={values.email} onChange={set('email')} error={errors.email} />
        <TextField id="phone" label="Phone" type="tel" required autoComplete="tel" inputMode="tel" placeholder="+91" value={values.phone} onChange={set('phone')} error={errors.phone} />
        <SelectField id="businessType" label="Type of business" required options={businessTypes} value={values.businessType} onChange={set('businessType')} error={errors.businessType} />
        <TextField id="gst" label="GST number" hint="For businesses registered in India." value={values.gst} onChange={(v) => set('gst')(v.toUpperCase())} error={errors.gst} />
        <TextField id="location" label="Delivery location" hint="City and country." autoComplete="address-level2" value={values.location} onChange={set('location')} className="sm:col-span-2" />
      </Fieldset>

      <Fieldset step={2} legend="Your requirement">
        <SelectField
          id="product"
          label="Packaging format"
          required
          options={[...products.map((p) => p.name), CUSTOM_FORMAT]}
          value={values.product}
          onChange={set('product')}
          error={errors.product}
        />
        <SelectField
          id="quantity"
          label="Quantity per order"
          required
          options={quantityBands.map((b) => b.label)}
          value={values.quantity}
          onChange={set('quantity')}
          error={errors.quantity}
        />
        <SelectField id="frequency" label="How often you will order" options={orderFrequencies} value={values.frequency} onChange={set('frequency')} />
        <SelectField id="colours" label="Print colours in the design" options={colourOptions} value={values.colours} onChange={set('colours')} />
        <TextField id="size" label="Size or capacity" placeholder="For example 200 × 300 mm, or 1 kg" value={values.size} onChange={set('size')} />
        <TextField id="material" label="Material, if known" placeholder="For example three-layer laminate" value={values.material} onChange={set('material')} />
        <TextArea
          id="message"
          label="Anything else we should know"
          placeholder="The product you pack, how it is filled, current packaging, target dates."
          value={values.message}
          onChange={set('message')}
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <label htmlFor="artwork" className="flex items-baseline justify-between gap-4 text-[0.9375rem] font-semibold">
            <span>Artwork or reference pack</span>
            <span className="text-[0.8125rem] font-normal text-steel-light">Optional</span>
          </label>
          <label
            htmlFor="artwork"
            className={`mt-3 flex cursor-pointer items-center justify-between gap-4 border border-dashed px-5 py-5 transition-colors hover:border-ink ${
              errors.artwork ? 'border-signal' : 'border-ink/30'
            }`}
          >
            <span className={artwork ? 'text-ink' : 'text-steel'}>
              {artwork ? artwork.name : `PDF, AI, EPS, JPG or PNG, up to ${ARTWORK_MAX_MB} MB`}
            </span>
            <span className="label shrink-0 text-ink">{artwork ? 'Replace file' : 'Choose file'}</span>
          </label>
          <input
            id="artwork"
            name="artwork"
            type="file"
            accept={ARTWORK_ACCEPT}
            className="sr-only"
            aria-describedby={errors.artwork ? 'artwork-error' : undefined}
            onChange={(e) => {
              setArtwork(e.target.files?.[0] ?? null)
              setErrors((er) => ({ ...er, artwork: undefined }))
            }}
          />
          {errors.artwork && (
            <p id="artwork-error" className="mt-2 text-[0.875rem] text-signal">
              {errors.artwork}
            </p>
          )}
        </div>
      </Fieldset>

      <AnimatePresence mode="wait" initial={false}>
        {belowMinimum ? (
          <m.div
            key="below"
            className="bg-ink p-8 text-film md:p-10"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease }}
            role="status"
          >
            <p className="label text-film/55">Below our minimum order</p>
            <p className="display mt-4 text-[1.9rem] leading-tight">We are not able to supply this quantity.</p>
            <p className="mt-4 max-w-[58ch] text-film/75">
              Gravure printing needs cylinders engraved for each design, so it is only economical in bulk. We work with
              businesses ordering production volumes and do not supply small or retail quantities. {moqLine()}.
            </p>
            <p className="mt-4 max-w-[58ch] text-film/75">
              If your volume will grow, choose the band that matches the quantity you expect to order.
            </p>
          </m.div>
        ) : (
          <m.div
            key="submit"
            className="space-y-8"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease }}
          >
            <div>
              <label className="flex cursor-pointer items-start gap-4">
                <input
                  id="confirm"
                  type="checkbox"
                  checked={values.confirm}
                  onChange={(e) => set('confirm')(e.target.checked)}
                  aria-invalid={errors.confirm ? true : undefined}
                  aria-describedby={errors.confirm ? 'confirm-error' : undefined}
                  className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-signal"
                />
                <span>
                  I am enquiring on behalf of a business, and I understand that orders are bulk production runs.
                  {' '}
                  <span className="text-steel">{moqLine()}.</span>
                </span>
              </label>
              {errors.confirm && (
                <p id="confirm-error" className="mt-2 pl-9 text-[0.875rem] text-signal">
                  {errors.confirm}
                </p>
              )}
            </div>

            {status.kind === 'failed' && (
              <p role="alert" className="border-l-2 border-signal bg-sheet p-5 text-[0.9375rem]">
                {status.message}
              </p>
            )}

            <button
              type="submit"
              disabled={status.kind === 'sending'}
              className="group label inline-flex h-14 w-full items-center justify-between gap-3 bg-signal px-7 text-white transition-colors duration-300 hover:bg-signal-deep disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:min-w-[18rem]"
            >
              <span>{status.kind === 'sending' ? 'Sending enquiry' : 'Send enquiry'}</span>
              <Arrow />
            </button>
          </m.div>
        )}
      </AnimatePresence>
    </form>
  )
}
