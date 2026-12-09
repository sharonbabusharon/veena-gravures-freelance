import { m } from 'motion/react'
import { useState } from 'react'
import { moqLine, site } from '../content/site'
import { ButtonLink } from '../components/ui/ButtonLink'
import { IllustrativeTag } from '../components/ui/IllustrativeTag'
import { PHOTOS, PhotoSources, photoImg } from '../components/ui/Photo'
import { RegisteredHeading } from '../components/ui/RegisteredHeading'
import { RegistrationMark } from '../components/ui/RegistrationMark'
import { IndustriesWall } from '../components/home/IndustriesWall'
import { InsightsPreview } from '../components/home/InsightsPreview'
import { Ordering } from '../components/home/Ordering'
import { ProcessFootnote, ProcessSection } from '../components/home/ProcessSection'
import { ProductRange } from '../components/home/ProductRange'
import { WhyGravure } from '../components/home/WhyGravure'

const ease = [0.22, 1, 0.36, 1] as const

// The hero photo fills a tall frame, so its height decides how wide a file is needed.
const HERO_SIZES = '(min-width: 1024px) calc((100vh - 15rem) * 1.5), max(100vw, 33rem)'

function Hero() {
  const [registered, setRegistered] = useState(false)

  return (
    <section className="shell grid gap-8 pt-7 pb-14 sm:pt-10 sm:pb-20 md:pt-16 lg:min-h-[calc(100svh-7.25rem)] lg:grid-cols-12 lg:gap-8 lg:pb-16">
      <div className="flex flex-col justify-center lg:col-span-7 lg:pr-6">
        <div className="flex items-center gap-3">
          <RegistrationMark
            className={`h-5 w-5 transition-[transform,color] duration-[1400ms] ease-press ${
              registered ? 'rotate-0 text-signal' : '-rotate-90 text-steel-light'
            }`}
          />
          <p className="label text-steel">{site.brand.descriptor}</p>
        </div>

        <RegisteredHeading
          lines={['Packaging,', 'printed in', 'perfect register.']}
          className="display display-xl mt-6 text-ink sm:mt-8"
          onRegistered={() => setRegistered(true)}
        />

        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.55, ease }}
        >
          <p className="mt-6 max-w-[46ch] text-base text-steel sm:mt-8 sm:text-lg md:text-xl">
            Rotogravure-printed pouches, laminates and shopping bags for manufacturers and brands that order in bulk.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4 sm:mt-10 sm:gap-y-5">
            <ButtonLink to={site.quoteCta.to}>{site.quoteCta.label}</ButtonLink>
            <ButtonLink to="/process" variant="text">
              See how gravure works
            </ButtonLink>
          </div>
          <p className="label mt-7 text-steel sm:mt-10">
            {site.b2b.bulkOnly} · {moqLine()}
          </p>
        </m.div>
      </div>

      <m.figure
        className="relative min-h-[17rem] overflow-hidden bg-film-2 sm:min-h-[22rem] lg:col-span-5 lg:min-h-0"
        initial={{ clipPath: 'inset(100% 0 0 0)' }}
        animate={{ clipPath: 'inset(0% 0 0 0)' }}
        transition={{ duration: 1.4, delay: 0.5, ease }}
      >
        <picture>
          <PhotoSources photo={PHOTOS.materialReels} sizes={HERO_SIZES} />
          <m.img
            {...photoImg(PHOTOS.materialReels, HERO_SIZES)}
            alt="Industrial printing press producing a precision printed design"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-center"
            initial={{ scale: 1.18 }}
            animate={{ scale: 1 }}
            transition={{ duration: 2.4, delay: 0.5, ease }}
          />
        </picture>
        <IllustrativeTag className="absolute bottom-4 left-4" />
      </m.figure>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <ProductRange />
      <ProcessSection />
      <ProcessFootnote />
      <WhyGravure />
      <IndustriesWall />
      <Ordering />
      <InsightsPreview />
    </>
  )
}
