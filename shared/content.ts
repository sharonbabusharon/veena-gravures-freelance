// The editable content of the website. The admin panel edits it, the server
// stores it, and the public site reads it. The data in catalogue.ts,
// process.ts and articles.ts is the starting content the database is seeded
// with, and what the site falls back to if the server is unreachable.

import { articles, type Article } from './articles.ts'
import { industries, products, type Industry, type Product } from './catalogue.ts'
import { glossary, processSteps, type GlossaryEntry, type ProcessStep } from './process.ts'

export type { Article, ArticleBlock } from './articles.ts'
export type { Industry, Product } from './catalogue.ts'
export type { GlossaryEntry, ProcessStep } from './process.ts'

export type ContactDetails = {
  address: string
  phone: string
  email: string
  hours: string
  mapEmbedUrl: string
}

export type SiteSettings = {
  brandName: string
  /** For example "10,000 pieces per design". Empty until the client confirms it. */
  moq: string
  contact: ContactDetails
  supplyDestinations: string[]
}

export type ProcessContent = { steps: ProcessStep[]; glossary: GlossaryEntry[] }

export type SiteContent = {
  settings: SiteSettings
  products: Product[]
  industries: Industry[]
  articles: Article[]
  process: ProcessContent
}

export type ContentKey = keyof SiteContent

export const CONTENT_KEYS: ContentKey[] = ['settings', 'products', 'industries', 'articles', 'process']

export const defaultSettings: SiteSettings = {
  // Open question for the client: "Veena Gravures" or "Veena Flexible Pack".
  brandName: 'Veena Flexible Pack',
  moq: '',
  contact: { address: '', phone: '', email: '', hours: '', mapEmbedUrl: '' },
  // From the earlier build; the client must confirm this list is current.
  supplyDestinations: ['India', 'Canada', 'United Kingdom', 'Netherlands', 'Germany', 'France', 'Saudi Arabia', 'Qatar'],
}

export const defaultContent: SiteContent = {
  settings: defaultSettings,
  products,
  industries,
  articles,
  process: { steps: processSteps, glossary },
}

/** The process diagram draws exactly this many stages. */
export const PROCESS_STAGE_COUNT = 8

/** Content as visitors see it: draft articles left out. */
export function publicContent(content: SiteContent): SiteContent {
  return { ...content, articles: content.articles.filter((a) => a.published !== false) }
}

/** Lower-case, hyphenated web address segment from a title. */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
