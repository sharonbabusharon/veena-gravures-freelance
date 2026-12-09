import { m } from 'motion/react'
import { moqLine } from '../../content/site'
import { Reveal, SectionHeading } from '../ui/Reveal'

const POINTS = [
  {
    title: 'The same colour, reorder after reorder',
    text: 'Your design is engraved into cylinders that can be kept for repeat runs, so later orders print to the same standard as the first.',
  },
  {
    title: 'Fine detail and dense colour',
    text: 'Ink sits in engraved cells, which gives sharp small text, smooth gradients and rich solid colour on film.',
  },
  {
    title: 'Economical at volume',
    text: 'Every colour needs its own engraved cylinder. That set-up cost is spread across the run, which is why gravure suits bulk orders and why a minimum order applies.',
  },
]

const ease = [0.22, 1, 0.36, 1] as const

/**
 * Qualitative chart: cost per pack falls as volume rises, and the minimum
 * order sits where gravure becomes economical. No figures are shown.
 */
function CostCurve() {
  const curve = 'M70 40C120 210 210 290 360 318S560 352 640 356'
  return (
    <figure className="bg-sheet p-6 md:p-10">
      <figcaption className="flex items-start justify-between gap-6">
        <span className="label text-steel">Cost per pack against order volume</span>
        <span className="label text-steel-light">Illustrative</span>
      </figcaption>
      <svg viewBox="0 0 680 420" className="mt-6 w-full text-ink" fill="none" role="img" aria-label="As order volume rises, the cost of each pack falls. Below the minimum order, gravure is not economical.">
        <rect x="60" y="20" width="200" height="350" fill="var(--color-film)" />
        <text x="160" y="52" textAnchor="middle" className="font-sans" fontSize="11" letterSpacing="2" fill="var(--color-steel)">
          NOT ECONOMICAL
        </text>
        <path d="M60 20V370H660" stroke="currentColor" strokeWidth="1.25" />
        <m.path
          d={curve}
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: '0px 0px -20% 0px' }}
          transition={{ duration: 1.8, ease }}
        />
        <m.g
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: '0px 0px -20% 0px' }}
          transition={{ duration: 0.6, delay: 1.1 }}
        >
          <path d="M260 20V370" stroke="var(--color-signal)" strokeWidth="1.5" strokeDasharray="6 5" />
          <rect x="268" y="28" width="132" height="26" fill="var(--color-signal)" />
          <text x="334" y="45" textAnchor="middle" className="font-sans" fontSize="11" letterSpacing="2" fill="#fff">
            MINIMUM ORDER
          </text>
        </m.g>
        <text x="660" y="398" textAnchor="end" className="font-sans" fontSize="11" letterSpacing="2" fill="var(--color-steel)">
          ORDER VOLUME →
        </text>
        <text x="44" y="24" textAnchor="end" className="font-sans" fontSize="11" letterSpacing="2" fill="var(--color-steel)" transform="rotate(-90 44 24)">
          COST PER PACK →
        </text>
      </svg>
      <p className="mt-4 text-[0.9375rem] text-steel">{moqLine()}. Ask us for the figure for your format.</p>
    </figure>
  )
}

export function WhyGravure() {
  return (
    <section className="py-28 md:py-40">
      <div className="shell grid gap-16 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <SectionHeading
            label="Why gravure, and why bulk"
            title={
              <>
                Built for
                <br />
                long runs.
              </>
            }
          />
          <ul className="mt-12 space-y-9">
            {POINTS.map((point, i) => (
              <Reveal as="li" key={point.title} delay={i * 0.08} className="border-t border-ink/15 pt-6">
                <h3 className="text-xl font-semibold tracking-[-0.01em]">{point.title}</h3>
                <p className="mt-2 text-steel">{point.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal className="lg:col-span-7 lg:col-start-6 lg:pl-8" delay={0.1}>
          <CostCurve />
        </Reveal>
      </div>
    </section>
  )
}
