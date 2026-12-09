import { useState } from 'react'
import { Link } from 'react-router'
import { industries } from '../../content/site'
import { ButtonLink } from '../ui/ButtonLink'
import { Reveal } from '../ui/Reveal'
import { RegistrationMark } from '../ui/RegistrationMark'

/**
 * The industries set as one long typographic line, to show breadth at a
 * glance. Hovering or focusing a sector dims the rest and shows what Veena
 * packs for it.
 */
export function IndustriesWall() {
  const [focus, setFocus] = useState<number | null>(null)
  const shown = industries[focus ?? 0]

  return (
    <section className="bg-sheet py-20 sm:py-28 md:py-40">
      <div className="shell">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <p className="label text-steel">Industries we supply</p>
          <p className="max-w-[40ch] text-steel md:text-right">
            From farm inputs to medical gloves, we print packaging for almost every sector that packs in pouches or bags.
          </p>
        </Reveal>

        {/* Desktop and tablet: the typographic wall */}
        <Reveal className="mt-12 hidden md:block" delay={0.05}>
          <ul
            className="display flex flex-wrap items-baseline text-[clamp(2.4rem,4.6vw,4.6rem)] leading-[1.12]"
            onMouseLeave={() => setFocus(null)}
          >
            {industries.map((industry, i) => (
              <li key={industry.slug} className="whitespace-nowrap">
                <Link
                  to={`/industries#${industry.slug}`}
                  onMouseEnter={() => setFocus(i)}
                  onFocus={() => setFocus(i)}
                  onBlur={() => setFocus(null)}
                  className={`transition-[color,opacity] duration-500 ease-press ${
                    focus === null ? 'text-ink' : focus === i ? 'text-signal' : 'text-ink opacity-25'
                  }`}
                >
                  {industry.name}
                </Link>
                {i < industries.length - 1 && (
                  <RegistrationMark className="mx-[0.3em] inline-block h-[0.32em] w-[0.32em] -translate-y-[0.12em] text-steel-light" />
                )}
              </li>
            ))}
          </ul>
          <div className="mt-12 flex min-h-[3.5rem] items-center gap-6 border-t border-ink/12 pt-6" aria-live="polite">
            <p className="label shrink-0 text-steel">{shown.name}</p>
            <p className="text-lg text-ink">{shown.examples}</p>
          </div>
        </Reveal>

        {/* Phones: a plain list with examples visible */}
        <ul className="mt-10 border-t border-ink/12 md:hidden">
          {industries.map((industry, i) => (
            <Reveal as="li" key={industry.slug} delay={i * 0.04} className={`border-b border-ink/12 py-4 ${i >= 5 ? 'hidden' : ''}`}>
              <Link to={`/industries#${industry.slug}`} className="block">
                <span className="display block text-[1.75rem] leading-tight">{industry.name}</span>
                <span className="mt-1 block text-steel">{industry.examples}</span>
              </Link>
            </Reveal>
          ))}
        </ul>

        <Reveal className="mt-8 flex flex-wrap items-center justify-between gap-6 sm:mt-12">
          <p className="text-steel">Not listed? Most sectors that pack in pouches or bags are covered. Ask us about yours.</p>
          <ButtonLink to="/industries" variant="outline">
            All industries
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  )
}
