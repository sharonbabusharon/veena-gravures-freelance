import { Link } from 'react-router'
import { articles } from '../content/site'
import { Arrow } from '../components/ui/ButtonLink'
import { PageIntro } from '../components/ui/PageIntro'
import { Reveal } from '../components/ui/Reveal'

export default function Insights() {
  return (
    <>
      <PageIntro
        label="Insights"
        title={['Notes on', 'flexible packaging.']}
        lede="Short, practical articles for packaging buyers: how gravure works, how formats differ, and what to settle before you ask for a quotation."
      />
      <section className="shell pb-28">
        <ul className="border-b border-ink/12">
          {articles.map((a, i) => (
            <Reveal as="li" key={a.slug} delay={i * 0.05}>
              <Link
                to={`/insights/${a.slug}`}
                className="group grid gap-4 border-t border-ink/12 py-10 md:grid-cols-12 md:items-baseline md:gap-8"
              >
                <span className="label text-steel md:col-span-2">{a.topic}</span>
                <span className="display text-[clamp(1.9rem,3.2vw,2.9rem)] leading-[1.05] transition-colors duration-300 group-hover:text-signal md:col-span-6">
                  {a.title}
                </span>
                <span className="text-steel md:col-span-3">{a.excerpt}</span>
                <span className="hidden justify-end md:col-span-1 md:flex">
                  <Arrow className="h-3 w-7 text-signal" />
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>
    </>
  )
}
