// Builds the HTML for every page address: the page rendered with the current
// content, its own title, description and share tags, structured data, the
// right status code, and hints to fetch its code early.

import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Request, Response } from 'express'
import type { SiteContent } from '../../../shared/content.ts'
import { SHARE_IMAGE, normalisePath, pageMeta, sitemapPaths, structuredData, type PageMeta } from '../../../shared/seo.ts'
import { config } from '../config.ts'
import { sendHtml, type Page } from './compress.ts'
import { contentRevision, publicContentJson, publicSiteContent } from './content.ts'

type Renderer = {
  render(url: string, content: SiteContent): Promise<string>
  pageFiles(pathname: string): string[]
}

type ManifestChunk = { file: string; imports?: string[]; isEntry?: boolean }

const indexHtml = path.join(config.clientDist, 'index.html')
const manifestFile = path.join(config.clientDist, '.vite', 'manifest.json')

// Rendered pages, kept until the content next changes. Only real pages
// without a query string are kept (the quotation form reads ?product=), so
// made-up addresses cannot fill the memory.
const rendered = new Map<string, Page & { revision: number }>()
const MAX_CACHED = 300

let renderer: Promise<Renderer | null> | null = null
let rendererBuiltAt = 0
let template: string | null = null
let manifest: Record<string, ManifestChunk> | null = null

function loadRenderer(): Promise<Renderer | null> {
  if (!existsSync(config.ssrEntry)) return Promise.resolve(null)
  // In development, pick up a fresh client build without restarting.
  const builtAt = config.isProduction ? 0 : statSync(config.ssrEntry).mtimeMs
  if (!renderer || builtAt !== rendererBuiltAt) {
    rendererBuiltAt = builtAt
    rendered.clear()
    const url = pathToFileURL(config.ssrEntry).href + (builtAt ? `?v=${builtAt}` : '')
    renderer = (import(url) as Promise<Renderer>).catch((err) => {
      console.error('Could not load the server renderer; pages will render in the browser only.', err)
      return null
    })
  }
  return renderer
}

function readTemplate(): string {
  // Re-read in development so a fresh client build is picked up without a restart.
  if (!template || !config.isProduction) template = readFileSync(indexHtml, 'utf8')
  return template
}

function readManifest(): Record<string, ManifestChunk> {
  if (!manifest || !config.isProduction) {
    manifest = existsSync(manifestFile) ? (JSON.parse(readFileSync(manifestFile, 'utf8')) as Record<string, ManifestChunk>) : {}
  }
  return manifest
}

/** The page's own code and everything it imports, except what the main bundle already preloads. */
function pageScripts(files: string[]): string[] {
  const chunks = readManifest()
  const entry = Object.values(chunks).find((c) => c.isEntry)
  const skip = new Set([entry?.file, ...(entry?.imports ?? []).map((k) => chunks[k]?.file)])
  const out = new Set<string>()
  const visit = (key: string) => {
    const chunk = chunks[key]
    if (!chunk || skip.has(chunk.file) || out.has(chunk.file)) return
    out.add(chunk.file)
    chunk.imports?.forEach(visit)
  }
  files.forEach(visit)
  return [...out]
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const jsonForHtml = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

export function siteOrigin(req: Request): string {
  return config.origin || `${req.protocol}://${req.get('host')}`
}

function headTags(meta: PageMeta, content: SiteContent, origin: string, noindex: boolean): string {
  const url = `${origin}${meta.path === '/' ? '/' : meta.path}`
  const image = `${origin}${SHARE_IMAGE.path}`
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
  ]
  if (noindex) tags.push('<meta name="robots" content="noindex" />')
  else tags.push(`<link rel="canonical" href="${escapeHtml(url)}" />`)
  tags.push(
    `<meta property="og:site_name" content="${escapeHtml(content.settings.brandName)}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta property="og:image:width" content="${SHARE_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${SHARE_IMAGE.height}" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  )
  if (meta.status === 200) {
    tags.push(`<script type="application/ld+json">${jsonForHtml(structuredData(meta, content, origin))}</script>`)
  }
  return tags.join('\n    ')
}

function fillTemplate(head: string, extraHead: string, body: string): string {
  return readTemplate()
    .replace(/<!--page-meta-->[\s\S]*?<!--\/page-meta-->/, head)
    .replace('</head>', `${extraHead}</head>`)
    .replace('<!--page-html-->', body)
}

export function hasBuiltSite(): boolean {
  return existsSync(indexHtml)
}

/** Any address that is not a file: a public page, or the admin panel. */
export async function sendPage(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-cache')
  const contentScript = `<script id="site-content" type="application/json">${publicContentJson()}</script>`

  // The admin panel renders in the browser only, and is kept out of search results.
  if (req.path === '/admin' || req.path.startsWith('/admin/')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    const brand = publicSiteContent().settings.brandName
    const head = `<title>Admin · ${escapeHtml(brand)}</title>\n    <meta name="robots" content="noindex, nofollow" />`
    sendHtml(req, res, { html: fillTemplate(head, contentScript, '') })
    return
  }

  // One address per page: no trailing slash, lower case.
  const canonical = normalisePath(req.path).toLowerCase()
  if (canonical !== req.path) {
    const query = req.originalUrl.slice(req.path.length)
    res.redirect(301, canonical + query)
    return
  }

  const content = publicSiteContent()
  const meta = pageMeta(req.path, content)
  const revision = contentRevision()
  res.status(meta.status)

  const cacheable = config.isProduction && meta.status === 200 && !req.originalUrl.includes('?')
  const cached = cacheable ? rendered.get(req.path) : undefined
  if (cached && cached.revision === revision) {
    sendHtml(req, res, cached)
    return
  }

  const ssr = await loadRenderer()
  let body = ''
  let scripts: string[] = []
  if (ssr) {
    try {
      body = await ssr.render(`${siteOrigin(req)}${req.originalUrl}`, content)
      scripts = pageScripts(ssr.pageFiles(req.path))
    } catch (err) {
      // The page still works: it renders in the browser instead.
      console.error(`Server rendering failed for ${req.path}`, err)
    }
  }

  const preload = scripts.map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`).join('')
  const head = headTags(meta, content, siteOrigin(req), config.noindex || meta.status !== 200)
  const html = fillTemplate(head, preload + contentScript, body)

  const page: Page & { revision: number } = { revision, html }
  if (cacheable && body) {
    if (rendered.size >= MAX_CACHED) rendered.clear()
    rendered.set(req.path, page)
  }
  sendHtml(req, res, page)
}

export function sendRobots(req: Request, res: Response): void {
  const lines = config.noindex
    ? ['User-agent: *', 'Disallow: /']
    : ['User-agent: *', 'Disallow: /admin', 'Disallow: /api/', '', `Sitemap: ${siteOrigin(req)}/sitemap.xml`]
  res.set('Cache-Control', 'public, max-age=3600').type('text/plain').send(lines.join('\n') + '\n')
}

export function sendSitemap(req: Request, res: Response): void {
  const origin = siteOrigin(req)
  const urls = sitemapPaths(publicSiteContent())
    .map((p) => `  <url><loc>${escapeHtml(origin + p)}</loc></url>`)
    .join('\n')
  res
    .set('Cache-Control', 'public, max-age=3600')
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
}
