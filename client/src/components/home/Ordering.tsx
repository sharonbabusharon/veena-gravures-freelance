import { moqLine, site } from '../../content/site'
import { ButtonLink } from '../ui/ButtonLink'
import { Reveal, SectionHeading } from '../ui/Reveal'

const STEPS = [
  {
    title: 'Send your requirement',
    text: 'Format, size, material, print colours and the volume you expect to order. Attach your artwork if it is ready.',
  },
  {
    title: 'Review and quotation',
    text: 'Our team checks the specification and replies with a quotation, the minimum order for your format and a lead time.',
  },
  {
    title: 'Approval and production',
    text: 'You approve the proof, the cylinders are engraved and your order goes into production.',
  },
]

const WE_SUPPLY = ['Manufacturers and food processors', 'Brand owners and private labels', 'Retail chains and distributors', 'Exporters and contract packers']

const NOT_FOR = [
  'Individual or household purchases',
  'Shops buying a few hundred bags',
  'Sample-only or one-off quantities',
  'Orders below the minimum quantity',
]

function Tick() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 text-signal" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2.5 8.5l3.5 3.5 7.5-8" />
    </svg>
  )
}

function Cross() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 text-steel-light" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
    </svg>
  )
}

export function Ordering() {
  return (
    <section className="py-20 sm:py-28 md:py-40">
      <div className="shell grid gap-16 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <SectionHeading
            label="Ordering"
            title={
              <>
                How a bulk
                <br />
                order works.
              </>
            }
          />
          <ol className="mt-12">
            {STEPS.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 0.08} className="grid grid-cols-[3.5rem_1fr] gap-4 border-t border-ink/15 py-7">
                <span className="display text-[2rem] leading-none text-signal tabular-nums">{i + 1}</span>
                <div>
                  <h3 className="text-xl font-semibold tracking-[-0.01em]">{step.title}</h3>
                  <p className="mt-2 text-steel">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>

        <Reveal className="lg:col-span-5 lg:col-start-8" delay={0.1}>
          <div className="bg-ink p-8 text-film md:p-10">
            <p className="label text-film/55">Who we supply</p>
            <ul className="mt-6 space-y-3">
              {WE_SUPPLY.map((item) => (
                <li key={item} className="flex gap-3">
                  <Tick />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="label mt-10 hidden text-film/55 sm:block">Not the right supplier for</p>
            <ul className="mt-6 hidden space-y-3 text-film/60 sm:block">
              {NOT_FOR.map((item) => (
                <li key={item} className="flex gap-3">
                  <Cross />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-10 border-t border-film/12 pt-8">
              <p className="label text-film">
                {site.b2b.bulkOnly} · {moqLine()}
              </p>
              <ButtonLink to={site.quoteCta.to} className="mt-6 w-full justify-between">
                {site.quoteCta.label}
              </ButtonLink>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
