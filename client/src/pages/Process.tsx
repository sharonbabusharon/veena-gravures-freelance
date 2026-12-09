import { glossary, processSteps, site } from '../content/site'
import { ProcessSection } from '../components/home/ProcessSection'
import { ProcessDiagram, STAGE_BOUNDS } from '../components/graphics/ProcessDiagram'
import { ButtonLink } from '../components/ui/ButtonLink'
import { PageIntro } from '../components/ui/PageIntro'
import { Reveal, SectionHeading } from '../components/ui/Reveal'

const pad = (n: number) => String(n).padStart(2, '0')

function StageDetail() {
  return (
    <section className="py-24 md:py-32">
      <div className="shell">
        <SectionHeading label="Stage by stage" title="What happens, and what it means for your order." />
        <ol className="mt-16 border-b border-ink/12">
          {processSteps.map((step, i) => {
            const [x0, x1] = STAGE_BOUNDS[i]
            return (
              <Reveal as="li" key={step.title} className="grid gap-8 border-t border-ink/12 py-12 md:grid-cols-12 md:gap-10">
                <div className="md:col-span-1">
                  <span className="display text-[2.25rem] leading-none text-signal tabular-nums">{pad(i + 1)}</span>
                </div>
                <div className="md:col-span-6">
                  <h3 className="display text-[2rem] leading-tight">{step.title}</h3>
                  <p className="mt-4 text-lg">{step.text}</p>
                  <p className="mt-4 text-steel">{step.detail}</p>
                  <p className="mt-6 border-l-2 border-signal pl-4 text-[0.9375rem]">
                    <span className="label mb-1 block text-steel">For your order</span>
                    {step.forYou}
                  </p>
                </div>
                <div className="flex h-44 items-center justify-center bg-sheet p-6 text-ink md:col-span-5 md:h-auto md:min-h-[15rem]">
                  <ProcessDiagram
                    active={i}
                    isolate
                    showMarkers={false}
                    viewBox={`${x0} 40 ${x1 - x0} 290`}
                    className="h-full max-h-56 w-auto max-w-full"
                  />
                </div>
              </Reveal>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

function Glossary() {
  return (
    <section className="bg-sheet py-24 md:py-32">
      <div className="shell grid gap-12 lg:grid-cols-12">
        <SectionHeading className="lg:col-span-4" label="Glossary" title="Terms you will hear." />
        <dl className="grid gap-x-10 sm:grid-cols-2 lg:col-span-8">
          {glossary.map((g, i) => (
            <Reveal key={g.term} delay={(i % 2) * 0.05} className="border-t border-ink/12 py-6">
              <dt className="display text-[1.5rem]">{g.term}</dt>
              <dd className="mt-2 text-steel">{g.text}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  )
}

export default function Process() {
  return (
    <>
      <PageIntro
        label="The process"
        title={['From artwork', 'to dispatch.']}
        lede="How a rotogravure print run becomes finished pouches and bags, one stage at a time. Scroll through the line below."
      />
      <ProcessSection />
      <StageDetail />
      <Glossary />
      <section className="shell flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
        <p className="display display-md max-w-[22ch]">Artwork ready? Tell us about the run.</p>
        <ButtonLink to={site.quoteCta.to}>{site.quoteCta.label}</ButtonLink>
      </section>
    </>
  )
}
