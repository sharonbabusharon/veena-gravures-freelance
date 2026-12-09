import { Link } from 'react-router'
import { moqLine, productOptions, products, site } from '../content/site'
import { ProductGrid } from '../components/products/ProductCard'
import { ButtonLink } from '../components/ui/ButtonLink'
import { PageIntro } from '../components/ui/PageIntro'
import { Reveal, SectionHeading } from '../components/ui/Reveal'

function Yes({ value }: { value: boolean }) {
  return value ? (
    <span className="inline-flex items-center gap-2 text-ink">
      <span aria-hidden="true" className="h-2 w-2 bg-signal" />
      Yes
    </span>
  ) : (
    <span className="text-steel-light">No</span>
  )
}

function FormatTable() {
  return (
    <section className="py-24 md:py-32">
      <div className="shell">
        <SectionHeading label="Choosing a format" title="Which pouch suits your product." />
        <Reveal delay={0.05} className="mt-12 overflow-x-auto">
          <table className="w-full min-w-[42rem] border-collapse text-left">
            <thead>
              <tr className="label border-b border-ink text-steel">
                <th scope="col" className="py-4 pr-6 font-semibold">Format</th>
                <th scope="col" className="py-4 pr-6 font-semibold">Stands on shelf</th>
                <th scope="col" className="py-4 pr-6 font-semibold">Reclosable</th>
                <th scope="col" className="py-4 font-semibold">Typical uses</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.slug} className="border-b border-ink/12 align-top">
                  <th scope="row" className="py-5 pr-6 font-normal">
                    <Link to={`/products/${p.slug}`} className="display text-xl hover:text-signal">
                      {p.name}
                    </Link>
                  </th>
                  <td className="py-5 pr-6">
                    <Yes value={p.standsUp} />
                  </td>
                  <td className="py-5 pr-6">
                    <Yes value={p.reclosable} />
                  </td>
                  <td className="py-5 text-steel">{p.uses.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      </div>
    </section>
  )
}

function Options() {
  return (
    <section className="bg-sheet py-24 md:py-32">
      <div className="shell grid gap-12 lg:grid-cols-12">
        <SectionHeading className="lg:col-span-5" label="Made to specification" title="What you can specify." />
        <ul className="grid gap-px bg-ink/10 sm:grid-cols-2 lg:col-span-7">
          {productOptions.map((o, i) => (
            <Reveal as="li" key={o.title} delay={i * 0.06} className="bg-sheet py-6 sm:p-6">
              <h3 className="text-lg font-semibold">{o.title}</h3>
              <p className="mt-2 text-steel">{o.text}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default function Products() {
  return (
    <>
      <PageIntro
        label="Products"
        title={['Pouches and bags,', 'printed to your artwork.']}
        lede="Seven packaging formats, each produced in bulk to your size, material and print specification."
      >
        <p className="label mt-8 text-steel">
          {site.b2b.bulkOnly} · {moqLine()}
        </p>
      </PageIntro>
      <div className="shell pb-8">
        <ProductGrid />
      </div>
      <FormatTable />
      <Options />
      <section className="shell flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
        <p className="display display-md max-w-[22ch]">Have a format in mind? Send us the specification.</p>
        <ButtonLink to={site.quoteCta.to}>{site.quoteCta.label}</ButtonLink>
      </section>
    </>
  )
}
