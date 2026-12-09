import { m } from 'motion/react'
import { Link, useParams } from 'react-router'
import { articles, site } from '../content/site'
import { Arrow, ButtonLink } from '../components/ui/ButtonLink'
import { Reveal } from '../components/ui/Reveal'
import NotFound from './NotFound'

const ease = [0.22, 1, 0.36, 1] as const

export default function Article() {
  const { slug } = useParams()
  const index = articles.findIndex((a) => a.slug === slug)
  if (index < 0) return <NotFound />

  const article = articles[index]
  const next = articles[(index + 1) % articles.length]

  return (
    <>
      <article className="shell pt-10 pb-24 md:pt-14 md:pb-32">
        <nav aria-label="Breadcrumb" className="label flex items-center gap-3 text-steel">
          <Link to="/insights" className="hover:text-ink">
            Insights
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink">{article.topic}</span>
        </nav>

        <m.header
          className="mt-12 md:mt-16"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease }}
        >
          <h1 className="display display-lg max-w-[20ch] text-balance">{article.title}</h1>
        </m.header>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <p className="text-lg text-steel">{article.excerpt}</p>
            {import.meta.env.DEV && (
              <p className="mt-6 border border-dashed border-signal/50 px-3 py-2 text-[0.875rem] text-signal">
                Sample article, pending company approval.
              </p>
            )}
          </aside>

          <Reveal className="max-w-[66ch] text-lg leading-[1.75] text-ink/90 lg:col-span-7 lg:col-start-5">
            {article.body.map((block, i) =>
              block.kind === 'heading' ? (
                <h2 key={i} className="display mt-12 mb-4 text-[1.9rem] leading-tight text-ink first:mt-0">
                  {block.text}
                </h2>
              ) : (
                <p key={i} className="mb-5">
                  {block.text}
                </p>
              ),
            )}

            <div className="mt-14 bg-ink p-8 text-film">
              <p className="display text-[1.6rem] leading-tight">Planning a bulk packaging run?</p>
              <p className="mt-3 text-film/70">Send us your format, material, print and expected volume.</p>
              <ButtonLink to={site.quoteCta.to} className="mt-6">
                {site.quoteCta.label}
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </article>

      {next.slug !== article.slug && (
        <Link to={`/insights/${next.slug}`} className="group block border-t border-ink/12 bg-sheet">
          <div className="shell flex items-center justify-between gap-6 py-12">
            <div>
              <p className="label text-steel">Next article</p>
              <p className="display display-md mt-3 max-w-[28ch] text-balance transition-colors group-hover:text-signal">{next.title}</p>
            </div>
            <Arrow className="h-4 w-10 text-signal" />
          </div>
        </Link>
      )}
    </>
  )
}
