// What search engines and link previews see for each page: title,
// description, canonical address, status and structured data. The server
// writes it into the HTML; the browser updates the title as visitors move
// between pages. Both use this file, so they always agree.

import type { SiteContent } from './content.ts'

export type Crumb = { name: string; path: string }

export type PageMeta = {
  title: string
  description: string
  /** Canonical path, without a trailing slash (except the home page). */
  path: string
  status: 200 | 404
  type: 'website' | 'article'
  breadcrumbs: Crumb[]
}

/** The picture shown when a page is shared (WhatsApp, LinkedIn, email). */
export const SHARE_IMAGE = { path: '/media/share.jpg', width: 1200, height: 630 }

/** Pages whose text is fixed in code. Products and articles come from the content. */
const PAGES: Record<string, { name: string; title: string; description: (c: SiteContent) => string }> = {
  '/products': {
    name: 'Products',
    title: 'Flexible packaging formats',
    description: () =>
      'Pouches and shopping bags, from centre seal and zipper pouches to laminated pouches, rotogravure printed and produced in bulk to your size, material and artwork.',
  },
  '/industries': {
    name: 'Industries',
    title: 'Industries we supply',
    description: () =>
      'Flexible packaging for food, agriculture, medical, pharmaceutical, FMCG and retail businesses, printed by rotogravure and produced in bulk.',
  },
  '/process': {
    name: 'Process',
    title: 'How rotogravure packaging is made',
    description: () =>
      'How a rotogravure print run becomes finished pouches and bags, stage by stage, from artwork approval and cylinder engraving to dispatch.',
  },
  '/about': {
    name: 'About',
    title: 'About us',
    description: (c) =>
      `${c.settings.brandName} prints and produces flexible packaging for manufacturers, brand owners and retail chains. Part of the Veena Group.`,
  },
  '/insights': {
    name: 'Insights',
    title: 'Insights on flexible packaging',
    description: () =>
      'Practical articles for packaging buyers: how gravure printing works, how pouch formats differ, and what to settle before asking for a quotation.',
  },
  '/contact': {
    name: 'Request a quotation',
    title: 'Request a quotation',
    description: () =>
      'Request a quotation for bulk flexible packaging. Share your format, material, print and expected volume. Business enquiries only.',
  },
}

const HOME: Crumb = { name: 'Home', path: '/' }

export function normalisePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

export function pageMeta(pathname: string, content: SiteContent): PageMeta {
  const brand = content.settings.brandName
  const path = normalisePath(pathname)
  const titled = (title: string) => `${title} | ${brand}`

  if (path === '/') {
    return {
      title: `${brand} | Rotogravure printing & flexible packaging`,
      description:
        'Rotogravure-printed pouches, laminates and shopping bags for manufacturers and brands that order in bulk. Business enquiries only.',
      path,
      status: 200,
      type: 'website',
      breadcrumbs: [],
    }
  }

  const fixed = PAGES[path]
  if (fixed) {
    return {
      title: titled(fixed.title),
      description: fixed.description(content),
      path,
      status: 200,
      type: 'website',
      breadcrumbs: [HOME, { name: fixed.name, path }],
    }
  }

  const product = path.match(/^\/products\/([^/]+)$/) && content.products.find((p) => `/products/${p.slug}` === path)
  if (product) {
    return {
      title: titled(product.name),
      description: `${product.short} Rotogravure printed and produced in bulk to your size, material and artwork.`,
      path,
      status: 200,
      type: 'website',
      breadcrumbs: [HOME, { name: 'Products', path: '/products' }, { name: product.name, path }],
    }
  }

  const article = path.match(/^\/insights\/([^/]+)$/) && content.articles.find((a) => `/insights/${a.slug}` === path)
  if (article) {
    return {
      title: titled(article.title),
      description: article.excerpt,
      path,
      status: 200,
      type: 'article',
      breadcrumbs: [HOME, { name: 'Insights', path: '/insights' }, { name: article.title, path }],
    }
  }

  return {
    title: titled('Page not found'),
    description: 'The address may have changed, or the page no longer exists.',
    path,
    status: 404,
    type: 'website',
    breadcrumbs: [],
  }
}

/** Every public page, for the sitemap. */
export function sitemapPaths(content: SiteContent): string[] {
  return [
    '/',
    ...Object.keys(PAGES),
    ...content.products.map((p) => `/products/${p.slug}`),
    ...content.articles.map((a) => `/insights/${a.slug}`),
  ]
}

/**
 * schema.org data for search engines: the company on every page, plus the
 * site on the home page, the breadcrumb trail on inner pages and the article
 * on Insights pages.
 */
export function structuredData(meta: PageMeta, content: SiteContent, origin: string): object {
  const { brandName, contact } = content.settings
  const url = (p: string) => `${origin}${p === '/' ? '/' : p}`
  const orgId = `${origin}/#organization`

  const contactPoint =
    contact.phone || contact.email
      ? {
          '@type': 'ContactPoint',
          contactType: 'sales',
          ...(contact.phone && { telephone: contact.phone }),
          ...(contact.email && { email: contact.email }),
        }
      : undefined

  const graph: object[] = [
    {
      '@type': 'Organization',
      '@id': orgId,
      name: brandName,
      url: url('/'),
      logo: url('/brand/veena-group-logo.png'),
      description: 'Rotogravure printing and flexible packaging for manufacturers and brands that order in bulk.',
      parentOrganization: { '@type': 'Organization', name: 'Veena Group' },
      ...(contact.address && { address: contact.address }),
      ...(contactPoint && { contactPoint }),
    },
  ]

  if (meta.path === '/') {
    graph.push({ '@type': 'WebSite', '@id': `${origin}/#website`, name: brandName, url: url('/'), publisher: { '@id': orgId } })
  }

  if (meta.breadcrumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: meta.breadcrumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: url(c.path) })),
    })
  }

  if (meta.type === 'article') {
    graph.push({
      '@type': 'Article',
      headline: meta.breadcrumbs.at(-1)?.name ?? meta.title,
      description: meta.description,
      mainEntityOfPage: url(meta.path),
      image: url(SHARE_IMAGE.path),
      author: { '@id': orgId },
      publisher: { '@id': orgId },
    })
  }

  return { '@context': 'https://schema.org', '@graph': graph }
}
