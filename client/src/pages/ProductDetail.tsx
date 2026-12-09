import { m } from 'motion/react'
import { Link, useParams } from 'react-router'
import { industriesForProduct, moqLine, productBySlug, productOptions, products, site } from '../content/site'
import { Dieline } from '../components/graphics/Dielines'
import { Arrow, ButtonLink } from '../components/ui/ButtonLink'
import { PRODUCT_PHOTOS, PhotoSources, photoImg } from '../components/ui/Photo'
import { Reveal } from '../components/ui/Reveal'
import NotFound from './NotFound'

const ease = [0.22, 1, 0.36, 1] as const

export default function ProductDetail() {
  const { slug } = useParams()
  const product = productBySlug(slug)
  if (!product) return <NotFound />

  const index = products.indexOf(product)
  const next = products[(index + 1) % products.length]
  const sectors = industriesForProduct(product.slug)

  return (
    <>
      <div className="shell pt-10 md:pt-14">
        <nav aria-label="Breadcrumb" className="label flex items-center gap-3 text-steel">
          <Link to="/products" className="hover:text-ink">
            Products
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink" aria-current="page">
            {product.name}
          </span>
        </nav>
      </div>

      <article className="shell grid gap-14 pt-10 pb-24 lg:grid-cols-12 lg:gap-10 lg:pb-32">
        <div className="lg:col-span-6">
          <m.div
            className="group bg-sheet p-4 sm:p-6 md:p-8 lg:sticky lg:top-28"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease }}
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-film-2 sm:aspect-[5/4] lg:aspect-[4/5]">
              <picture>
                <PhotoSources photo={PRODUCT_PHOTOS[product.slug]} sizes="(min-width: 1024px) 45vw, 100vw" />
                <img
                  {...photoImg(PRODUCT_PHOTOS[product.slug], '(min-width: 1024px) 45vw, 100vw')}
                  alt={`Illustrative ${product.name.toLowerCase()} packaging`}
                  className="h-full w-full object-cover"
                />
              </picture>
              <span className="label absolute bottom-4 left-4 bg-ink/80 px-3 py-2 text-[0.55rem] text-film">Illustrative image</span>
            </div>
            <div className="mt-5 flex items-center gap-5 border-t border-ink/10 pt-5">
              <div className="h-24 w-20 shrink-0 text-ink"><Dieline slug={product.slug} /></div>
              <p className="label text-steel">Format drawing<br />not to scale</p>
            </div>
          </m.div>
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <m.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.1, ease }}>
            <h1 className="display display-lg">{product.name}</h1>
            <p className="mt-6 text-xl text-steel">{product.short}</p>
          </m.div>

          <Reveal className="mt-10 space-y-5 border-t border-ink/12 pt-10 text-lg leading-relaxed">
            {product.description.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </Reveal>

          {product.variants && (
            <Reveal className="mt-12">
              <h2 className="label text-steel">Bag types</h2>
              <ul className="mt-5 flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <li key={v} className="border border-ink/20 px-4 py-2 text-[0.9375rem]">
                    {v}
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          <Reveal className="mt-12 grid gap-10 sm:grid-cols-2">
            <div>
              <h2 className="label text-steel">Typical uses</h2>
              <ul className="mt-5 space-y-2">
                {product.uses.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </div>
            {sectors.length > 0 && (
              <div>
                <h2 className="label text-steel">Industries</h2>
                <ul className="mt-5 space-y-2">
                  {sectors.map((s) => (
                    <li key={s.slug}>
                      <Link to={`/industries#${s.slug}`} className="underline decoration-ink/20 underline-offset-4 hover:decoration-signal">
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Reveal>

          <Reveal className="mt-14">
            <h2 className="label text-steel">What you can specify</h2>
            <dl className="mt-5 divide-y divide-ink/12 border-y border-ink/12">
              {productOptions.map((o) => (
                <div key={o.title} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
                  <dt className="font-semibold">{o.title}</dt>
                  <dd className="text-steel">{o.text}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal className="mt-14 bg-ink p-8 text-film">
            <p className="label text-film/55">
              {site.b2b.bulkOnly} · {moqLine()}
            </p>
            <p className="display mt-4 text-[1.75rem] leading-tight">Quote for {product.name.toLowerCase()}</p>
            <p className="mt-3 text-film/70">
              Send the size, material, print colours and the volume you expect to order.
            </p>
            <ButtonLink to={`${site.quoteCta.to}?product=${product.slug}`} className="mt-6 w-full justify-between sm:w-auto">
              {site.quoteCta.label}
            </ButtonLink>
          </Reveal>
        </div>
      </article>

      <Link
        to={`/products/${next.slug}`}
        className="group block border-t border-ink/12 bg-sheet transition-colors hover:bg-[#fbfbfc]"
      >
        <div className="shell flex items-center justify-between gap-6 py-12">
          <div>
            <p className="label text-steel">Next format</p>
            <p className="display display-md mt-3 transition-colors group-hover:text-signal">{next.name}</p>
          </div>
          <Arrow className="h-4 w-10 text-signal" />
        </div>
      </Link>
    </>
  )
}
