import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { industries, productBySlug, site } from '../content/site'
import { Dieline } from '../components/graphics/Dielines'
import { ButtonLink } from '../components/ui/ButtonLink'
import { PageIntro } from '../components/ui/PageIntro'
import { Reveal } from '../components/ui/Reveal'

/** Tracks which industry section is in the middle of the screen. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length) setActive(visible[0].target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [ids])
  return active
}

export default function Industries() {
  const ids = useMemo(() => industries.map((i) => i.slug), [])
  const active = useActiveSection(ids)

  return (
    <>
      <PageIntro
        label="Industries"
        title={['Packaging for the', 'sectors that feed,', 'heal and supply.']}
        lede="From food staples and farm inputs to medical gloves, we print flexible packaging for businesses across almost every major sector."
      />

      <div className="shell grid gap-10 pb-24 lg:grid-cols-12 lg:pb-32">
        <nav aria-label="Industries" className="hidden lg:col-span-3 lg:block">
          <ul className="sticky top-28 space-y-1 border-l border-ink/12">
            {industries.map((ind) => (
              <li key={ind.slug}>
                <Link
                  to={{ hash: ind.slug }}
                  className={`-ml-px block border-l-2 py-1.5 pl-5 text-[0.9375rem] transition-colors ${
                    active === ind.slug ? 'border-signal text-ink' : 'border-transparent text-steel hover:text-ink'
                  }`}
                >
                  {ind.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-9">
          {industries.map((ind) => (
            <section key={ind.slug} id={ind.slug} aria-labelledby={`${ind.slug}-title`} className="border-t border-ink/12 py-14 first:border-t-0 first:pt-0 md:py-20">
              <Reveal className="grid gap-6 md:grid-cols-9">
                <div className="md:col-span-5">
                  <h2 id={`${ind.slug}-title`} className="display display-md">
                    {ind.name}
                  </h2>
                  <p className="label mt-4 text-steel">{ind.examples}</p>
                </div>
                <p className="text-lg text-steel md:col-span-4">{ind.text}</p>
              </Reveal>

              <Reveal delay={0.08} className="mt-10">
                <p className="label text-steel-light">Typical formats</p>
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {ind.formats.map((slug) => {
                    const p = productBySlug(slug)
                    if (!p) return null
                    return (
                      <li key={slug} className="flex">
                        <Link
                          to={`/products/${slug}`}
                          className="group flex w-full flex-col items-center border border-ink/8 bg-sheet p-4 text-center transition-colors hover:border-ink/25"
                        >
                          <div className="h-24 w-20 text-ink">
                            <Dieline slug={slug} />
                          </div>
                          <span className="mt-3 text-[0.875rem] leading-snug transition-colors group-hover:text-signal">
                            {p.name}
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </Reveal>
            </section>
          ))}
        </div>
      </div>

      <section className="bg-ink text-film">
        <div className="shell flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
          <div>
            <p className="label text-film/55">Not listed?</p>
            <p className="display display-md mt-4 max-w-[24ch]">
              Most sectors that pack in pouches or bags are covered. Ask us about yours.
            </p>
          </div>
          <ButtonLink to={site.quoteCta.to}>{site.quoteCta.label}</ButtonLink>
        </div>
      </section>
    </>
  )
}
