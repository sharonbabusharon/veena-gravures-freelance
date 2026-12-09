import express, { Router } from 'express'
import { requireUser } from '../lib/auth.ts'
import { allContent, isContentKey, saveContent } from '../lib/content.ts'
import { adminAuth } from './admin-auth.ts'
import { adminEnquiries } from './admin-enquiries.ts'

export const admin = Router()

admin.use(express.json({ limit: '2mb' }))
admin.use((_req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow')
  next()
})

admin.use('/', adminAuth)
admin.use('/enquiries', requireUser(), adminEnquiries)

admin.get('/content', requireUser(), (_req, res) => {
  res.set('Cache-Control', 'no-store').json(allContent())
})

admin.put('/content/:key', requireUser(), (req, res) => {
  const key = String(req.params.key)
  if (!isContentKey(key)) {
    res.status(404).json({ message: 'Unknown section.' })
    return
  }
  const version = Number(req.body?.version)
  const result = saveContent(key, req.body?.value, version, req.user!.name)
  if (!result.ok) {
    res.status(result.status).json({ message: result.message, problems: result.problems })
    return
  }
  console.info(`Content "${key}" saved by user ${req.user!.id} (version ${result.entry.version}).`)
  res.json(result.entry)
})
