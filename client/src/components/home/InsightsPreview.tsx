import { Link } from 'react-router'
import { articles } from '../../content/site'
import { Arrow, ButtonLink } from '../ui/ButtonLink'
import { Reveal, SectionHeading } from '../ui/Reveal'

export function InsightsPreview() {
  return (
    <section className="border-t border-ink/10 py-20 sm:py-28 md:py-36">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <SectionHeading label="Insights" title="Notes for packaging buyers." />
          <Reveal>
            <ButtonLink to="/insights" variant="text">
              All articles
            </ButtonLink>
          </Reveal>
        </div>
        <ul className="mt-14 grid gap-px bg-ink/10 md:grid-cols-3">
          {articles.slice(0, 3).map((article, i) => (
            <Reveal as="li" key={article.slug} delay={i * 0.07} className={`bg-film md:flex md:first:*:pl-0 ${i > 0 ? 'hidden' : 'flex'}`}>
              <Link to={`/insights/${article.slug}`} className="group flex w-full flex-col py-8 md:px-8">
                <p className="label text-steel">{article.topic}</p>
                <h3 className="display mt-5 text-[1.85rem] leading-[1.08] transition-colors duration-300 group-hover:text-signal">
                  {article.title}
                </h3>
                <p className="mt-4 text-steel">{article.excerpt}</p>
                <p className="label mt-auto flex items-center gap-3 pt-8 text-ink">
                  Read <Arrow className="text-signal" />
                </p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
