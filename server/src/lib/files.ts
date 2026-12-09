import { randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileExtension } from '../../../shared/enquiry.ts'
import { config } from '../config.ts'

type Detected = { kind: 'pdf' | 'postscript' | 'png' | 'jpeg'; mime: string }

/** Identifies a file from its first bytes rather than trusting its name. */
export function detectFileType(buf: Buffer): Detected | null {
  const starts = (sig: number[]) => sig.every((b, i) => buf[i] === b)
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return { kind: 'pdf', mime: 'application/pdf' }
  if (buf.subarray(0, 4).toString('latin1') === '%!PS') return { kind: 'postscript', mime: 'application/postscript' }
  if (starts([0xc5, 0xd0, 0xd3, 0xc6])) return { kind: 'postscript', mime: 'application/postscript' } // DOS EPS
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { kind: 'png', mime: 'image/png' }
  if (starts([0xff, 0xd8, 0xff])) return { kind: 'jpeg', mime: 'image/jpeg' }
  return null
}

// Which detected contents each file extension may contain. Illustrator files
// are PDF-based (modern) or PostScript (older versions).
const ALLOWED: Record<string, Detected['kind'][]> = {
  pdf: ['pdf'],
  ai: ['pdf', 'postscript'],
  eps: ['postscript'],
  png: ['png'],
  jpg: ['jpeg'],
  jpeg: ['jpeg'],
}

export function checkArtwork(name: string, buf: Buffer): { ok: true; detected: Detected; ext: string } | { ok: false } {
  const ext = fileExtension(name)
  const detected = detectFileType(buf)
  if (!detected || !ALLOWED[ext]?.includes(detected.kind)) return { ok: false }
  return { ok: true, detected, ext: ext === 'jpeg' ? 'jpg' : ext }
}

/**
 * Writes an attachment outside any web-served folder, under a generated name.
 * The visitor's original file name is kept only as metadata.
 */
export async function storeArtwork(reference: string, ext: string, buf: Buffer): Promise<string> {
  const dir = path.join(config.dataDir, 'enquiry-files')
  await mkdir(dir, { recursive: true })
  const file = `${reference}-${randomBytes(6).toString('hex')}.${ext}`
  await writeFile(path.join(dir, file), buf, { flag: 'wx' })
  return file
}

export function artworkPath(file: string): string {
  return path.join(config.dataDir, 'enquiry-files', path.basename(file))
}

/** A display-safe version of the uploaded file name. */
export function cleanFileName(name: string): string {
  return path.basename(name).replace(/[^\w.\- ()]+/g, '_').slice(0, 120) || 'artwork'
}
