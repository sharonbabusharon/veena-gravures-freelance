import { Link } from 'react-router'
import { products, site, type Product } from '../../content/site'
import { Dieline } from '../graphics/Dielines'
import { Arrow } from '../ui/ButtonLink'
import { PRODUCT_PHOTOS, PhotoSources, photoImg } from '../ui/Photo'
import { Reveal } from '../ui/Reveal'

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      to={`/products/${product.slug}`}
      className="group relative flex w-full flex-col bg-sheet p-4 outline-offset-[-2px] transition-colors duration-500 hover:bg-[#fbfbfc] sm:p-6 md:p-8"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-film-2">
        <picture>
          <PhotoSources photo={PRODUCT_PHOTOS[product.slug]} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
          <img
            {...photoImg(PRODUCT_PHOTOS[product.slug], '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw')}
            alt={`Illustrative ${product.name.toLowerCase()} packaging`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-press group-hover:scale-[1.03]"
          />
        </picture>
        <div className="absolute right-3 bottom-3 h-20 w-16 bg-film/92 p-2 text-ink shadow-sm backdrop-blur-sm" aria-hidden="true">
          <Dieline slug={product.slug} />
        </div>
        <span className="label absolute bottom-3 left-3 bg-ink/80 px-2 py-1 text-[0.5rem] text-film">Illustrative</span>
      </div>
      <h3 className="display mt-5 text-[1.55rem] leading-[1.05]">{product.name}</h3>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-steel">{product.short}</p>
      <p className="label mt-auto flex items-center justify-between gap-4 pt-6 text-[0.625rem] text-ink/70">
        <span>{product.variants ? `${product.variants.length} bag types` : product.uses[0]}</span>
        <Arrow className="text-signal" />
      </p>
    </Link>
  )
}

/** The seven formats plus a navy tile for custom requirements, on a hairline grid. */
export function ProductGrid() {
  return (
    <ul className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product, i) => (
        <Reveal as="li" key={product.slug} delay={(i % 4) * 0.06} className={i >= 4 ? 'hidden sm:flex' : 'flex'}>
          <ProductCard product={product} />
        </Reveal>
      ))}
      <Reveal as="li" delay={0.18} className="hidden sm:flex">
        <Link to={site.quoteCta.to} className="group flex w-full flex-col justify-between bg-ink p-6 text-film md:p-8">
          <p className="label text-film/55">Custom requirement</p>
          <div className="mt-16">
            <p className="display text-[2rem] leading-[1.05]">Need a size or format not listed here?</p>
            <p className="mt-4 text-[0.9375rem] text-film/70">
              Send us the specification and expected volume. We will tell you what we can produce.
            </p>
            <p className="label mt-8 flex items-center gap-3 text-film">
              Send a specification <Arrow className="text-signal" />
            </p>
          </div>
        </Link>
      </Reveal>
    </ul>
  )
}
