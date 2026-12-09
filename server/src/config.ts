import { randomBytes } from 'node:crypto'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')

function str(name: string, fallback = ''): string {
  return process.env[name]?.trim() || fallback
}

function int(name: string, fallback: number): number {
  const n = Number.parseInt(str(name), 10)
  return Number.isFinite(n) ? n : fallback
}

const isProduction = str('NODE_ENV', 'development') === 'production'

export const config = {
  isProduction,
  port: int('PORT', 5181),
  origin: str('ORIGIN').replace(/\/$/, ''),
  trustProxy: int('TRUST_PROXY', 0),
  dataDir: path.resolve(root, str('DATA_DIR', 'data')),
  clientDist: path.resolve(root, '../client/dist'),
  // The server renderer built by the client's npm run build.
  ssrEntry: path.resolve(root, '../client/dist-ssr/entry-server.js'),
  // For a staging copy: ask search engines to stay away from every page.
  noindex: str('NOINDEX') === 'true',
  // A per-process secret in development keeps hashes meaningful within one run.
  ipHashSecret: str('IP_HASH_SECRET') || randomBytes(32).toString('hex'),
  mail: {
    transport: (str('MAIL_TRANSPORT', 'file') === 'smtp' ? 'smtp' : 'file') as 'smtp' | 'file',
    from: str('MAIL_FROM', 'Veena Flexible Pack <no-reply@localhost>'),
    salesTo: str('SALES_EMAIL')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    acknowledge: str('SEND_ACKNOWLEDGEMENT', 'true') === 'true',
    smtp: {
      host: str('SMTP_HOST'),
      port: int('SMTP_PORT', 587),
      secure: str('SMTP_SECURE', 'false') === 'true',
      user: str('SMTP_USER'),
      pass: str('SMTP_PASS'),
    },
  },
  backup: {
    // Relative paths are inside DATA_DIR.
    dir: path.resolve(path.resolve(root, str('DATA_DIR', 'data')), str('BACKUP_DIR', 'backups')),
    keep: Math.max(1, int('BACKUP_KEEP', 14)),
    // Automatic daily backups: on in production unless BACKUPS=off.
    auto: isProduction ? str('BACKUPS', 'on') !== 'off' : str('BACKUPS', 'off') === 'on',
  },
  limits: {
    perHour: int('ENQUIRY_LIMIT_PER_HOUR', 5),
    perDay: int('ENQUIRY_LIMIT_PER_DAY', 200),
    // Submissions faster than this after the form loaded are treated as automated.
    minFillMs: 4000,
  },
}

/** Stops a production start with missing settings; warns in development. */
export function checkConfig(): void {
  const problems: string[] = []
  if (!config.mail.salesTo.length) problems.push('SALES_EMAIL is empty, so enquiries are stored but not emailed.')
  if (config.isProduction) {
    if (!config.origin) problems.push('ORIGIN must be set to the public address of the site.')
    if (!process.env.IP_HASH_SECRET) problems.push('IP_HASH_SECRET must be set.')
    if (config.mail.transport !== 'smtp') problems.push('MAIL_TRANSPORT must be "smtp" in production.')
    if (config.mail.transport === 'smtp' && !config.mail.smtp.host) problems.push('SMTP_HOST is empty.')
  }
  if (!problems.length) return
  const message = problems.map((p) => `  - ${p}`).join('\n')
  if (config.isProduction) throw new Error(`Configuration problems:\n${message}`)
  console.warn(`Configuration warnings:\n${message}`)
}
