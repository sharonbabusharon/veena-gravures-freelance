import {
  CONTENT_KEYS,
  PROCESS_STAGE_COUNT,
  SLUG_PATTERN,
  defaultContent,
  publicContent,
  type Article,
  type ContentKey,
  type Industry,
  type ProcessContent,
  type Product,
  type SiteContent,
  type SiteSettings,
} from '../../../shared/content.ts'
import { db } from '../db.ts'

// ---- Storage ---------------------------------------------------------------

type Row = { key: string; value: string; version: number; updated_at: string; updated_by: string | null }

export type ContentEntry<K extends ContentKey = ContentKey> = {
  value: SiteContent[K]
  version: number
  updatedAt: string
  updatedBy: string | null
}

let cache: { [K in ContentKey]: ContentEntry<K> } | null = null
let publicJson: string | null = null
let publicValue: SiteContent | null = null
// Goes up on every save, so pages rendered from older content can be thrown away.
let revision = 0

function load() {
  const rows = db.prepare('SELECT * FROM content').all() as Row[]
  const byKey = new Map(rows.map((r) => [r.key, r]))
  const entries = {} as Record<ContentKey, ContentEntry>
  for (const key of CONTENT_KEYS) {
    let row = byKey.get(key)
    if (!row) {
      // First run: seed with the content the site was built with.
      const now = new Date().toISOString()
      db.prepare('INSERT INTO content (key, value, version, updated_at, updated_by) VALUES (?, ?, 1, ?, NULL)').run(
        key,
        JSON.stringify(defaultContent[key]),
        now,
      )
      row = { key, value: JSON.stringify(defaultContent[key]), version: 1, updated_at: now, updated_by: null }
    }
    entries[key] = { value: JSON.parse(row.value), version: row.version, updatedAt: row.updated_at, updatedBy: row.updated_by }
  }
  cache = entries as typeof cache
}

export function allContent(): { [K in ContentKey]: ContentEntry<K> } {
  if (!cache) load()
  return cache!
}

export function siteContent(): SiteContent {
  const all = allContent()
  return Object.fromEntries(CONTENT_KEYS.map((k) => [k, all[k].value])) as SiteContent
}

/** The content as visitors see it (draft articles left out). */
export function publicSiteContent(): SiteContent {
  publicValue ??= publicContent(siteContent())
  return publicValue
}

/** The public content as JSON, made safe to place inside an HTML <script> element. */
export function publicContentJson(): string {
  publicJson ??= JSON.stringify(publicSiteContent())
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  return publicJson
}

export function contentRevision(): number {
  return revision
}

export function productNames(): string[] {
  return allContent().products.value.map((p) => p.name)
}

export type SaveResult =
  | { ok: true; entry: ContentEntry }
  | { ok: false; status: 400 | 409; message: string; problems?: string[] }

export function saveContent(key: ContentKey, input: unknown, version: number, userName: string): SaveResult {
  const current = allContent()[key]
  if (version !== current.version) {
    return {
      ok: false,
      status: 409,
      message: `${current.updatedBy ?? 'Someone'} saved changes to this section while you were editing. Reload to see them, then make your changes again.`,
    }
  }
  const checked = VALIDATORS[key](input)
  if (checked.problems.length) {
    return { ok: false, status: 400, message: 'Some fields need attention.', problems: checked.problems }
  }
  const now = new Date().toISOString()
  db.prepare('UPDATE content SET value = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE key = ? AND version = ?').run(
    JSON.stringify(checked.value),
    now,
    userName,
    key,
    version,
  )
  const entry: ContentEntry = { value: checked.value as never, version: version + 1, updatedAt: now, updatedBy: userName }
  ;(cache as Record<ContentKey, ContentEntry>)[key] = entry
  publicJson = null
  publicValue = null
  revision++
  return { ok: true, entry }
}

// ---- Validation ------------------------------------------------------------
// Each validator returns a cleaned copy (trimmed, unknown properties dropped)
// and a list of problems written for the person editing.

class Check {
  problems: string[] = []

  text(value: unknown, label: string, max: number, options: { required?: boolean; multiline?: boolean } = {}): string {
    let v = typeof value === 'string' ? value : ''
    v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    v = options.multiline ? v.replace(/\r\n?/g, '\n').trim() : v.replace(/\s+/g, ' ').trim()
    if (options.required && !v) this.problems.push(`${label}: enter some text.`)
    else if (v.length > max) this.problems.push(`${label}: shorten to ${max} characters or fewer (now ${v.length}).`)
    return v
  }

  list(value: unknown, label: string, maxItems: number, maxLength: number, minItems = 0): string[] {
    const items = (Array.isArray(value) ? value : [])
      .map((v, i) => this.text(v, `${label}, item ${i + 1}`, maxLength))
      .filter(Boolean)
    if (items.length < minItems) this.problems.push(`${label}: add at least ${minItems}.`)
    if (items.length > maxItems) this.problems.push(`${label}: keep to ${maxItems} or fewer.`)
    return items
  }

  array(value: unknown, label: string): unknown[] {
    if (!Array.isArray(value)) {
      this.problems.push(`${label}: missing.`)
      return []
    }
    return value
  }

  slug(value: unknown, label: string, seen: Set<string>): string {
    const v = typeof value === 'string' ? value.trim() : ''
    if (!SLUG_PATTERN.test(v)) this.problems.push(`${label}: the web address may use only lower-case letters, numbers and hyphens.`)
    else if (seen.has(v)) this.problems.push(`${label}: the web address "${v}" is already used.`)
    seen.add(v)
    return v
  }
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

const EMAIL = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/

function checkSettings(input: unknown) {
  const c = new Check()
  const v = obj(input)
  const contact = obj(v.contact)
  const value: SiteSettings = {
    brandName: c.text(v.brandName, 'Company name', 80, { required: true }),
    moq: c.text(v.moq, 'Minimum order', 80),
    contact: {
      address: c.text(contact.address, 'Address', 300, { multiline: true }),
      phone: c.text(contact.phone, 'Phone', 60),
      email: c.text(contact.email, 'Email', 160),
      hours: c.text(contact.hours, 'Office hours', 120),
      mapEmbedUrl: c.text(contact.mapEmbedUrl, 'Map', 2000),
    },
    supplyDestinations: c.list(v.supplyDestinations, 'Countries supplied', 40, 60),
  }
  if (value.contact.email && !EMAIL.test(value.contact.email)) c.problems.push('Email: enter an address like sales@company.com.')
  if (value.contact.mapEmbedUrl && !value.contact.mapEmbedUrl.startsWith('https://www.google.com/maps/embed?')) {
    c.problems.push('Map: paste the address from Google Maps > Share > Embed a map (it starts with https://www.google.com/maps/embed?).')
  }
  return { value, problems: c.problems }
}

function checkProducts(input: unknown) {
  const c = new Check()
  const items = c.array(input, 'Products')
  const expected = defaultContent.products.map((p) => p.slug)
  // The set of products is fixed: each has its own drawing on the site.
  if (items.length !== expected.length || items.some((p, i) => obj(p).slug !== expected[i])) {
    c.problems.push('Products: the list of products cannot be changed here, only their details.')
  }
  const names = new Set<string>()
  const value: Product[] = items.map((raw, i) => {
    const p = obj(raw)
    const label = `Product ${i + 1}`
    const name = c.text(p.name, `${label} name`, 80, { required: true })
    if (names.has(name.toLowerCase())) c.problems.push(`${label}: another product is already called "${name}".`)
    names.add(name.toLowerCase())
    const product: Product = {
      slug: expected[i] ?? String(p.slug),
      name,
      short: c.text(p.short, `${name || label}: summary`, 240, { required: true }),
      description: c.list(p.description, `${name || label}: description`, 6, 1200, 1),
      uses: c.list(p.uses, `${name || label}: typical uses`, 12, 80),
      standsUp: p.standsUp === true,
      reclosable: p.reclosable === true,
    }
    const variants = c.list(p.variants, `${name || label}: types`, 12, 80)
    if (variants.length) product.variants = variants
    return product
  })
  return { value, problems: c.problems }
}

function checkIndustries(input: unknown) {
  const c = new Check()
  const items = c.array(input, 'Industries')
  if (!items.length) c.problems.push('Industries: keep at least one industry.')
  if (items.length > 30) c.problems.push('Industries: keep to 30 or fewer.')
  const productSlugs = new Set(allContent().products.value.map((p) => p.slug))
  const slugs = new Set<string>()
  const value: Industry[] = items.map((raw, i) => {
    const v = obj(raw)
    const name = c.text(v.name, `Industry ${i + 1} name`, 80, { required: true })
    const label = name || `Industry ${i + 1}`
    const formats = (Array.isArray(v.formats) ? v.formats : []).filter(
      (f, j, all): f is string => typeof f === 'string' && productSlugs.has(f) && all.indexOf(f) === j,
    )
    return {
      slug: c.slug(v.slug, label, slugs),
      name,
      examples: c.text(v.examples, `${label}: examples`, 160),
      text: c.text(v.text, `${label}: description`, 600, { required: true }),
      formats,
    }
  })
  return { value, problems: c.problems }
}

function checkArticles(input: unknown) {
  const c = new Check()
  const items = c.array(input, 'Articles')
  if (items.length > 200) c.problems.push('Articles: keep to 200 or fewer.')
  const slugs = new Set<string>()
  const value: Article[] = items.map((raw, i) => {
    const v = obj(raw)
    const title = c.text(v.title, `Article ${i + 1} title`, 160, { required: true })
    const label = title ? `"${title}"` : `Article ${i + 1}`
    const blocks = c.array(v.body, `${label}: text`)
    const body = blocks
      .map((b, j) => {
        const block = obj(b)
        return {
          kind: block.kind === 'heading' ? ('heading' as const) : ('paragraph' as const),
          text: c.text(block.text, `${label}: paragraph ${j + 1}`, 4000),
        }
      })
      .filter((b) => b.text)
    if (!body.length) c.problems.push(`${label}: add the article text.`)
    if (body.length > 300) c.problems.push(`${label}: the article is too long.`)
    return {
      slug: c.slug(v.slug, label, slugs),
      title,
      excerpt: c.text(v.excerpt, `${label}: summary`, 300, { required: true }),
      topic: c.text(v.topic, `${label}: topic`, 40, { required: true }),
      body,
      published: v.published !== false,
    }
  })
  return { value, problems: c.problems }
}

function checkProcess(input: unknown) {
  const c = new Check()
  const v = obj(input)
  const steps = c.array(v.steps, 'Stages')
  if (steps.length !== PROCESS_STAGE_COUNT) c.problems.push(`Stages: the diagram has exactly ${PROCESS_STAGE_COUNT} stages.`)
  const value: ProcessContent = {
    steps: steps.map((raw, i) => {
      const s = obj(raw)
      const label = `Stage ${i + 1}`
      return {
        title: c.text(s.title, `${label} title`, 80, { required: true }),
        text: c.text(s.text, `${label}: summary`, 400, { required: true }),
        detail: c.text(s.detail, `${label}: detail`, 800, { required: true }),
        forYou: c.text(s.forYou, `${label}: what it means for you`, 400, { required: true }),
      }
    }),
    glossary: c
      .array(v.glossary, 'Glossary')
      .map((raw, i) => {
        const g = obj(raw)
        return {
          term: c.text(g.term, `Glossary term ${i + 1}`, 60, { required: true }),
          text: c.text(g.text, `Glossary term ${i + 1}: meaning`, 300, { required: true }),
        }
      }),
  }
  if (value.glossary.length > 40) c.problems.push('Glossary: keep to 40 terms or fewer.')
  return { value, problems: c.problems }
}

const VALIDATORS: Record<ContentKey, (input: unknown) => { value: unknown; problems: string[] }> = {
  settings: checkSettings,
  products: checkProducts,
  industries: checkIndustries,
  articles: checkArticles,
  process: checkProcess,
}

export function isContentKey(key: string): key is ContentKey {
  return (CONTENT_KEYS as string[]).includes(key)
}
