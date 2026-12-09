// Compressed responses without compressing on every request: scripts and
// styles use the .br and .gz copies made at build time, and pages are
// compressed once and kept with the rendered HTML.

import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import type { NextFunction, Request, Response } from 'express'
import { config } from '../config.ts'

type Encoding = 'br' | 'gzip'
type Variant = { file: string; size: number }

const SUFFIX: Record<string, Encoding> = { '.br': 'br', '.gz': 'gzip' }

function bestEncoding(req: Request, available: Encoding[]): Encoding | null {
  const chosen = req.acceptsEncodings(...available)
  return chosen === 'br' || chosen === 'gzip' ? chosen : null
}

/** Serves /assets/app.js as app.js.br or app.js.gz when the browser accepts it. */
export function precompressedFiles(root: string) {
  let index = new Map<string, Partial<Record<Encoding, Variant>>>()
  let builtAt = -1

  const refresh = () => {
    const marker = path.join(root, 'index.html')
    const stamp = existsSync(marker) ? statSync(marker).mtimeMs : 0
    if (stamp === builtAt) return
    builtAt = stamp
    index = new Map()
    if (!existsSync(root)) return
    for (const rel of readdirSync(root, { recursive: true }) as string[]) {
      const encoding = SUFFIX[path.extname(rel)]
      if (!encoding) continue
      const file = path.join(root, rel)
      const url = '/' + rel.slice(0, -path.extname(rel).length).split(path.sep).join('/')
      index.set(url, { ...index.get(url), [encoding]: { file, size: statSync(file).size } })
    }
  }

  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    // In development the build can change under a running server.
    if (!config.isProduction || builtAt < 0) refresh()
    const variants = index.get(req.path)
    if (!variants) return next()
    const encoding = bestEncoding(req, Object.keys(variants) as Encoding[])
    const variant = encoding && variants[encoding]
    if (!encoding || !variant) return next()

    res.setHeader('Content-Encoding', encoding)
    res.setHeader('Content-Length', variant.size)
    res.setHeader('Vary', 'Accept-Encoding')
    res.type(path.extname(req.path))
    if (req.path.startsWith('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    if (req.method === 'HEAD') return void res.end()
    createReadStream(variant.file).on('error', next).pipe(res)
  }
}

export type Page = { html: string; br?: Buffer; gzip?: Buffer }

/** Sends a page, compressed if the browser accepts it. Compressed copies are kept on the page object. */
export function sendHtml(req: Request, res: Response, page: Page): void {
  res.setHeader('Vary', 'Accept-Encoding')
  res.type('html')
  const encoding = bestEncoding(req, ['br', 'gzip'])
  if (encoding === 'br') {
    page.br ??= brotliCompressSync(page.html, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
    res.setHeader('Content-Encoding', 'br')
    res.send(page.br)
  } else if (encoding === 'gzip') {
    page.gzip ??= gzipSync(page.html, { level: 6 })
    res.setHeader('Content-Encoding', 'gzip')
    res.send(page.gzip)
  } else {
    res.send(page.html)
  }
}
