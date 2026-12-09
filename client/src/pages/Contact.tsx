import { moqLine, site } from '../content/site'
import { QuoteForm } from '../components/contact/QuoteForm'
import { PageIntro } from '../components/ui/PageIntro'
import { Reveal } from '../components/ui/Reveal'

const NEXT_STEPS = [
  'Our team reviews the specification and volume.',
  'You receive a quotation, the minimum order for your format and a lead time.',
  'Once you approve the proof, cylinders are engraved and production is scheduled.',
]

function ContactDetails() {
  const { address, phone, email, hours, mapEmbedUrl } = site.contact
  const rows = [
    { label: 'Address', value: address },
    { label: 'Phone', value: phone, href: phone ? `tel:${phone.replace(/\s/g, '')}` : undefined },
    { label: 'Email', value: email, href: email ? `mailto:${email}` : undefined },
    { label: 'Hours', value: hours },
  ]
  const known = rows.filter((r) => r.value)
  const showPending = import.meta.env.DEV && known.length < rows.length

  return (
    <div className="mt-12 border-t border-ink/12 pt-8">
      <p className="label text-steel">Contact details</p>
      {known.length > 0 && (
        <dl className="mt-5 space-y-4">
          {known.map((r) => (
            <div key={r.label}>
              <dt className="text-[0.875rem] text-steel">{r.label}</dt>
              <dd className="mt-1 whitespace-pre-line">
                {r.href ? (
                  <a href={r.href} className="underline decoration-ink/20 underline-offset-4 hover:decoration-signal">
                    {r.value}
                  </a>
                ) : (
                  r.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {showPending && (
        <p className="mt-5 border border-dashed border-signal/50 px-3 py-2 text-[0.875rem] text-signal">
          Address, phone, email and hours are awaiting details from the company.
        </p>
      )}
      {mapEmbedUrl && (
        <iframe
          title={`Map showing ${site.brand.name}`}
          src={mapEmbedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="mt-8 aspect-[4/3] w-full border-0 grayscale"
        />
      )}
    </div>
  )
}

export default function Contact() {
  return (
    <>
      <PageIntro
        label="Request a quotation"
        title={['Tell us about', 'your print run.']}
        lede="Business enquiries only. Share your format, material, print and expected volume, and our team will reply with a quotation."
      />
      <section className="shell grid gap-16 pb-28 lg:grid-cols-12 lg:gap-10">
        <aside className="lg:col-span-4">
          <Reveal className="lg:sticky lg:top-28">
            <div className="bg-ink p-8 text-film">
              <p className="label text-film/55">Before you enquire</p>
              <p className="display mt-4 text-[1.6rem] leading-tight">{site.b2b.bulkOnly}.</p>
              <p className="mt-3 text-film/70">
                We supply manufacturers, brand owners and retail chains in production volumes. We do not supply
                individuals, small shops or sample-only quantities.
              </p>
              <p className="label mt-6 text-film">{moqLine()}</p>
            </div>
            <div className="mt-12">
              <p className="label text-steel">What happens next</p>
              <ol className="mt-5 space-y-4">
                {NEXT_STEPS.map((s, i) => (
                  <li key={s} className="grid grid-cols-[1.75rem_1fr] gap-2">
                    <span className="display text-xl leading-tight text-signal">{i + 1}</span>
                    <span className="text-steel">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
            <ContactDetails />
          </Reveal>
        </aside>
        <div className="lg:col-span-7 lg:col-start-6">
          <QuoteForm />
        </div>
      </section>
    </>
  )
}
