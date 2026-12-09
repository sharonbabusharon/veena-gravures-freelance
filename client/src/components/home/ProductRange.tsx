import { ProductGrid } from '../products/ProductCard'
import { ButtonLink } from '../ui/ButtonLink'
import { Reveal, SectionHeading } from '../ui/Reveal'

export function ProductRange() {
  return (
    <section className="py-20 sm:py-28 md:py-40">
      <div className="shell grid gap-10 md:grid-cols-12 md:items-end">
        <SectionHeading
          className="md:col-span-7"
          label="Product range"
          title={
            <>
              Seven formats,
              <br />
              printed to your artwork.
            </>
          }
        />
        <Reveal className="md:col-span-5" delay={0.1}>
          <p className="max-w-[44ch] text-lg text-steel">
            Every format is produced to your size, material and print specification, in bulk production runs.
          </p>
          <ButtonLink to="/products" variant="text" className="mt-6">
            All products
          </ButtonLink>
        </Reveal>
      </div>
      <div className="shell mt-10 sm:mt-16 md:mt-20">
        <ProductGrid />
      </div>
    </section>
  )
}
