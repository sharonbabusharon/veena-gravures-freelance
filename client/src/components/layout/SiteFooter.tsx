import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { industries, moqLine, products, site } from '../../content/site'
import { ButtonLink } from '../ui/ButtonLink'
import { RegistrationMark } from '../ui/RegistrationMark'
import { BrandLockup } from './BrandLockup'

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="label text-film/50">{title}</h2>
      <ul className="mt-5 space-y-2.5 text-[0.9375rem]">{children}</ul>
    </div>
  )
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link to={to} className="text-film/80 transition-colors hover:text-white">
        {children}
      </Link>
    </li>
  )
}

export function SiteFooter() {
  const { address, phone, email } = site.contact
  const hasContact = Boolean(address || phone || email)

  return (
    <footer className="bg-ink text-film">
      <div aria-hidden="true" className="control-bar opacity-90" />

      <div className="shell grid gap-12 pt-20 pb-16 md:grid-cols-12 md:pt-28">
        <div className="md:col-span-7">
          <p className="label text-film/50">{site.b2b.headline}</p>
          <p className="display display-lg mt-6 max-w-[13ch]">Planning a bulk packaging run?</p>
        </div>
        <div className="flex flex-col justify-end md:col-span-5">
          <p className="max-w-[44ch] text-film/70">
            Send us your pouch or bag format, material, printing requirements and expected order volume. Our team
            reviews every business enquiry and replies with a quotation.
          </p>
          <p className="label mt-5 text-film/50">
            {site.b2b.bulkOnly} · {moqLine()}
          </p>
          <ButtonLink to={site.quoteCta.to} className="mt-8 self-start">
            {site.quoteCta.label}
          </ButtonLink>
        </div>
      </div>

      <div className="shell grid gap-12 border-t border-film/10 py-16 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <BrandLockup tone="light" />
          <p className="mt-6 max-w-[34ch] text-[0.9375rem] text-film/60">
            {site.brand.descriptor}. Part of {site.brand.group}.
          </p>
        </div>
        <div className="lg:col-span-3">
          <Column title="Products">
            {products.map((p) => (
              <FooterLink key={p.slug} to={`/products/${p.slug}`}>
                {p.name}
              </FooterLink>
            ))}
          </Column>
        </div>
        <div className="lg:col-span-3">
          <Column title="Industries">
            {industries.slice(0, 7).map((ind) => (
              <FooterLink key={ind.slug} to={`/industries#${ind.slug}`}>
                {ind.name}
              </FooterLink>
            ))}
          </Column>
        </div>
        <div className="lg:col-span-2">
          <Column title="Company">
            {site.nav
              .filter((n) => !['/products', '/industries'].includes(n.to))
              .map((n) => (
                <FooterLink key={n.to} to={n.to}>
                  {n.label}
                </FooterLink>
              ))}
          </Column>
          {hasContact && (
            <address className="mt-8 space-y-1 text-[0.9375rem] text-film/80 not-italic">
              {address && <p className="whitespace-pre-line">{address}</p>}
              {phone && <p>{phone}</p>}
              {email && <p>{email}</p>}
            </address>
          )}
        </div>
      </div>

      <div className="shell flex flex-col gap-4 border-t border-film/10 py-8 text-[0.8125rem] text-film/50 md:flex-row md:items-center md:justify-between">
        <p className="flex items-center gap-3">
          <RegistrationMark className="h-3.5 w-3.5 text-film/40" />© {new Date().getFullYear()} {site.brand.name}
        </p>
        <p className="max-w-[70ch]">
          Photographs marked “Illustrative image” are stock photographs and do not show {site.brand.name} products or
          facilities.
        </p>
      </div>
    </footer>
  )
}
