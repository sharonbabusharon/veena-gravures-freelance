// Site-wide content. Everything editable comes from the admin panel: the
// server places the current content in the page as JSON (#site-content), and
// it is read once here, before any component renders. If it is missing (for
// example, the server is down during development) the content the site was
// built with is used instead.
//
// When the server renders a page, it calls setSiteContent() with the current
// content first. Read these exports while rendering, never into a
// module-level constant, or a server render would keep stale content.

import {
  defaultContent,
  publicContent,
  type Article,
  type Industry,
  type Product,
  type SiteContent,
} from '../../../shared/content'

export type { Article, ArticleBlock, GlossaryEntry, Industry, ProcessStep, Product } from '../../../shared/content'
export { productOptions } from '../../../shared/catalogue'
export { businessTypes, orderFrequencies, quantityBands, type QuantityBand } from '../../../shared/enquiry'

function readContent(): SiteContent {
  const fallback = publicContent(defaultContent)
  try {
    const el = typeof document !== 'undefined' ? document.getElementById('site-content') : null
    if (!el?.textContent) return fallback
    const injected = JSON.parse(el.textContent) as Partial<SiteContent>
    return { ...fallback, ...injected }
  } catch {
    return fallback
  }
}

export type NavItem = { label: string; to: string }

function siteDetails(content: SiteContent) {
  return {
    brand: {
      name: content.settings.brandName,
      group: 'Veena Group',
      descriptor: 'Rotogravure printing & flexible packaging',
      // Sized for the header and footer; the full-size file is for search engines.
      logo: '/brand/veena-group-logo-128.png',
    },
    b2b: {
      moq: content.settings.moq || null,
      headline: 'Manufacturer for brands & businesses',
      bulkOnly: 'Bulk orders only',
    },
    contact: content.settings.contact,
    nav: [
      { label: 'Products', to: '/products' },
      { label: 'Industries', to: '/industries' },
      { label: 'Process', to: '/process' },
      { label: 'About', to: '/about' },
      { label: 'Insights', to: '/insights' },
      { label: 'Contact', to: '/contact' },
    ] satisfies NavItem[],
    quoteCta: { label: 'Request a quotation', to: '/contact' },
  }
}

const initial = readContent()
let current = initial

/** All of the content, as currently shown. */
export function siteContent(): SiteContent {
  return current
}

export let products: Product[] = initial.products
export let industries: Industry[] = initial.industries
export let articles: Article[] = initial.articles
export let processSteps = initial.process.steps
export let glossary = initial.process.glossary
export let supplyDestinations = initial.settings.supplyDestinations
export let site = siteDetails(initial)

/** Server rendering only: use this content for the page about to render. */
export function setSiteContent(content: SiteContent): void {
  current = content
  products = content.products
  industries = content.industries
  articles = content.articles
  processSteps = content.process.steps
  glossary = content.process.glossary
  supplyDestinations = content.settings.supplyDestinations
  site = siteDetails(content)
}

export function moqLine(): string {
  return site.b2b.moq ? `Minimum order ${site.b2b.moq}` : 'Minimum order quantities apply'
}

export function productBySlug(slug: string | undefined): Product | undefined {
  return products.find((p) => p.slug === slug)
}

/** Industries that list a given product among their typical formats. */
export function industriesForProduct(slug: string): Industry[] {
  return industries.filter((i) => i.formats.includes(slug))
}
