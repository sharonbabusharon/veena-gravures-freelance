import { m, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { site, supplyDestinations } from '../content/site'
import { ButtonLink } from '../components/ui/ButtonLink'
import { IllustrativeTag } from '../components/ui/IllustrativeTag'
import { PHOTOS, PhotoSources, photoImg } from '../components/ui/Photo'
import { PageIntro } from '../components/ui/PageIntro'
import { RegistrationMark } from '../components/ui/RegistrationMark'
import { Reveal, SectionHeading } from '../components/ui/Reveal'

type Fact = { label: string; value: string; pending?: boolean }

// Pending facts show only in development, as a reminder of what the client
// still has to supply. They never render on the live site.
const facts = (): Fact[] => [
  { label: 'Company', value: site.brand.name },
  { label: 'Group', value: site.brand.group },
  { label: 'Business', value: 'Rotogravure printing and flexible packaging' },
  { label: 'Products', value: 'Printed pouches, laminates and shopping bags' },
  { label: 'Customers', value: 'Businesses only, in bulk production runs' },
  { label: 'Established', value: 'Awaiting details from the company', pending: true },
  { label: 'Location', value: 'Awaiting details from the company', pending: true },
  { label: 'Certifications', value: 'Awaiting details from the company', pending: true },
]

const PRINCIPLES = [
  {
    title: 'Business to business',
    text: 'We supply manufacturers, brand owners and retail chains. Every order is planned as a production run, not a retail sale.',
  },
  {
    title: 'Consistent from run to run',
    text: 'Packs are judged side by side on the shelf. We treat consistent colour and careful presentation as the basis of the work.',
  },
  {
    title: 'Your artwork, your specification',
    text: 'Customers bring their design and requirement; we print and produce to it. We do not offer graphic design services.',
  },
]

const BANNER_SIZES = 'min(100vw, 1440px)'

function Banner() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%'])
  return (
    <div ref={ref} className="shell">
      <div className="relative aspect-[16/9] overflow-hidden bg-film-2 md:aspect-[21/9]">
        <picture>
          <PhotoSources photo={PHOTOS.pressLine} sizes={BANNER_SIZES} />
          <m.img
            {...photoImg(PHOTOS.pressLine, BANNER_SIZES)}
            alt="Industrial printing machines arranged across a factory floor"
            className="absolute inset-0 h-[116%] w-full object-cover object-[50%_55%]"
            style={{ y, top: '-8%' }}
          />
        </picture>
        <IllustrativeTag className="absolute bottom-4 left-4" />
      </div>
    </div>
  )
}

export default function About() {
  const shownFacts = facts().filter((f) => !f.pending || import.meta.env.DEV)

  return (
    <>
      <PageIntro
        label="About"
        title={['A gravure printer', 'for businesses.']}
        lede={`${site.brand.name} prints and produces flexible packaging for manufacturers, brand owners and retail chains. It is part of the ${site.brand.group}.`}
      />
      <Banner />

      <section className="py-24 md:py-32">
        <div className="shell grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeading label="What we do" title="Print at the centre of the pack." />
            <Reveal className="mt-10 space-y-5 text-lg leading-relaxed text-ink/85">
              <p>
                Our main service is rotogravure printing for flexible packaging. Your design is engraved into cylinders,
                printed onto film colour by colour, and produced as pouches and bags in the format your product needs.
              </p>
              <p>
                Customers come to us with a requirement: a product to pack, a size, a design and a volume. Our role is to
                review it and turn it into printed packaging that represents the brand properly, order after order.
              </p>
            </Reveal>
          </div>
          <Reveal className="lg:col-span-5 lg:col-start-8" delay={0.1}>
            <dl className="border-t border-ink">
              {shownFacts.map((f) => (
                <div key={f.label} className="grid grid-cols-[8.5rem_1fr] gap-4 border-b border-ink/12 py-4">
                  <dt className="label pt-1 text-steel">{f.label}</dt>
                  <dd className={f.pending ? 'border border-dashed border-signal/50 px-2 py-0.5 text-[0.9375rem] text-signal' : ''}>
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <section className="bg-sheet py-24 md:py-32">
        <div className="shell">
          <SectionHeading label="How we work" title="Three things we hold to." />
          <ul className="mt-14 grid gap-px bg-ink/10 md:grid-cols-3">
            {PRINCIPLES.map((p, i) => (
              <Reveal as="li" key={p.title} delay={i * 0.07} className="bg-sheet py-8 md:px-8 md:first:pl-0">
                <h3 className="display text-[1.75rem] leading-tight">{p.title}</h3>
                <p className="mt-4 text-steel">{p.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-ink py-24 text-film md:py-32">
        <div className="shell grid gap-12 lg:grid-cols-12">
          <SectionHeading tone="light" className="lg:col-span-5" label="Supply" title="Packaging for India and abroad." />
          <Reveal className="lg:col-span-7" delay={0.08}>
            <p className="max-w-[52ch] text-lg text-film/70">
              We supply businesses across India and export to customers overseas. Destinations we have supplied include:
            </p>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
              {supplyDestinations.map((d) => (
                <li key={d} className="display flex items-center gap-3 text-[1.75rem]">
                  <RegistrationMark className="h-3 w-3 text-signal" />
                  {d}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="shell flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
        <p className="display display-md max-w-[22ch]">Looking for a packaging partner for bulk runs?</p>
        <ButtonLink to={site.quoteCta.to}>{site.quoteCta.label}</ButtonLink>
      </section>
    </>
  )
}
