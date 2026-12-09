import path from 'node:path'
import express, { type NextFunction, type Request, type Response } from 'express'
import { checkConfig, config } from './config.ts'
import { db } from './db.ts'
import { countUsers, createUser } from './lib/auth.ts'
import { scheduleBackups } from './lib/backup.ts'
import { publicContentJson } from './lib/content.ts'
import { verifyMailer } from './lib/mailer.ts'
import { precompressedFiles } from './lib/compress.ts'
import { hasBuiltSite, sendPage, sendRobots, sendSitemap } from './lib/pages.ts'
import { admin } from './routes/admin.ts'
import { enquiries } from './routes/enquiries.ts'

checkConfig()

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', config.trustProxy || false)

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // Animation libraries write inline styles.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  // The map on the contact page.
  'frame-src https://www.google.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
  if (config.isProduction) {
    res.setHeader('Content-Security-Policy', CSP)
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
  if (config.noindex) res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  next()
})

// API
app.get('/api/health', (_req, res) => {
  res.set('Cache-Control', 'no-store').json({ ok: true })
})
// The public site's editable content. The page HTML already carries it; this
// is for the development server, which builds its pages separately.
app.get('/api/content', (_req, res) => {
  res.set('Cache-Control', 'no-cache').type('application/json').send(publicContentJson())
})
app.use('/api/enquiries', enquiries)
app.use('/api/admin', admin)
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Not found.' })
})

app.get('/robots.txt', sendRobots)
app.get('/sitemap.xml', sendSitemap)

// The built website. In development Vite serves it instead, on its own port.
if (config.isProduction || hasBuiltSite()) {
  app.use(precompressedFiles(config.clientDist))
  app.use(
    express.static(config.clientDist, {
      index: false,
      setHeaders(res, filePath) {
        // Vite fingerprints everything under /assets, so it can be cached for good.
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
        }
      },
    }),
  )
  // Every other address without a file extension is a page: rendered here
  // with the current content, then taken over by the app in the browser.
  // Requests for missing files fall through to 404.
  app.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || path.extname(req.path)) return next()
    sendPage(req, res).catch(next)
  })
}

app.use((_req, res) => {
  res.status(404).type('text/plain').send('Not found.')
})

app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  console.error(err)
  if (res.headersSent) return
  const type = (err as { type?: string }).type
  if (type === 'entity.parse.failed') return void res.status(400).json({ message: 'The request could not be read.' })
  if (type === 'entity.too.large') return void res.status(413).json({ message: 'That is too much content to save at once.' })
  const message = 'Something went wrong on our side. Try again in a few minutes.'
  if (req.path.startsWith('/api/')) res.status(500).json({ message })
  else res.status(500).type('text/plain').send('Something went wrong.')
})

// In development, a first admin user can come from .env so a fresh checkout can sign in.
// In production, create users with: npm run admin -- create <email> "<name>"
if (!config.isProduction && countUsers() === 0 && process.env.DEV_ADMIN_EMAIL && process.env.DEV_ADMIN_PASSWORD) {
  await createUser({ email: process.env.DEV_ADMIN_EMAIL, name: 'Development admin', password: process.env.DEV_ADMIN_PASSWORD, mustChange: false })
  console.log(`Created development admin ${process.env.DEV_ADMIN_EMAIL} from .env.`)
}
if (countUsers() === 0) console.warn('No admin users yet. Create one with: npm run admin -- create <email> "<name>"')
if (config.backup.auto) scheduleBackups()

const server = app.listen(config.port, () => {
  console.log(`Veena server on http://localhost:${config.port} (${config.isProduction ? 'production' : 'development'})`)
  console.log(`Mail: ${config.mail.transport === 'smtp' ? `SMTP via ${config.mail.smtp.host}` : `written to ${path.join(config.dataDir, 'outbox')}`}`)
  void verifyMailer()
})

function shutdown() {
  server.close(() => {
    db.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(0), 5000).unref()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
