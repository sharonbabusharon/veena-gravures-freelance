import { Router } from 'express'
import { db } from '../db.ts'
import {
  burnPasswordCheck,
  clearLoginFailures,
  countUsers,
  createUser,
  deleteUser,
  endOtherSessions,
  endSession,
  findUserByEmail,
  findUserById,
  listUsers,
  loginBlocked,
  passwordProblem,
  recordLoginFailure,
  requireUser,
  sessionInfo,
  setPassword,
  startSession,
  verifyPassword,
} from '../lib/auth.ts'
import { hashIp } from '../lib/rate-limit.ts'

export const adminAuth = Router()

const EMAIL = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/

const str = (v: unknown) => (typeof v === 'string' ? v : '')

function newEnquiryCount(): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'`).get() as { n: number }).n
}

adminAuth.post('/login', async (req, res) => {
  const email = str(req.body?.email).trim().toLowerCase()
  const password = str(req.body?.password)
  const ipHash = hashIp(req.ip ?? 'unknown')

  if (loginBlocked(ipHash, email)) {
    res.status(429).json({ message: 'Too many unsuccessful sign-in attempts. Wait 15 minutes, then try again.' })
    return
  }
  if (!email || !password || password.length > 200) {
    res.status(400).json({ message: 'Enter your email address and password.' })
    return
  }

  const row = findUserByEmail(email)
  const valid = row ? await verifyPassword(password, row.password_hash) : (await burnPasswordCheck(password), false)
  if (!row || !valid) {
    recordLoginFailure(ipHash, email)
    res.status(401).json({ message: 'The email address or password is incorrect.' })
    return
  }

  clearLoginFailures(email)
  startSession(res, row.id)
  console.info(`Admin sign-in: user ${row.id}.`)
  res.json({
    user: { id: row.id, email: row.email, name: row.name, mustChangePassword: row.must_change_password === 1 },
    newEnquiries: newEnquiryCount(),
  })
})

adminAuth.post('/logout', (req, res) => {
  endSession(req, res)
  res.status(204).end()
})

adminAuth.get('/session', (req, res) => {
  res.set('Cache-Control', 'no-store')
  const user = sessionInfo(req, res)
  if (!user) {
    res.status(401).json({ message: 'Sign in to continue.' })
    return
  }
  res.json({ user, newEnquiries: newEnquiryCount() })
})

adminAuth.post('/account/password', requireUser({ allowPasswordChangePending: true }), async (req, res) => {
  const current = str(req.body?.current)
  const next = str(req.body?.next)
  const row = findUserById(req.user!.id)!
  if (!(await verifyPassword(current, row.password_hash))) {
    res.status(400).json({ message: 'Your current password is incorrect.', errors: { current: 'Your current password is incorrect.' } })
    return
  }
  const problem = passwordProblem(next) ?? (next === current ? 'Choose a password different from your current one.' : null)
  if (problem) {
    res.status(400).json({ message: problem, errors: { next: problem } })
    return
  }
  await setPassword(row.id, next)
  // Any other signed-in browsers must sign in again with the new password.
  endOtherSessions(row.id, req)
  res.json({ user: { ...req.user!, mustChangePassword: false } })
})

// ---- Users -----------------------------------------------------------------

adminAuth.get('/users', requireUser(), (_req, res) => {
  res.json({ users: listUsers() })
})

adminAuth.post('/users', requireUser(), async (req, res) => {
  const email = str(req.body?.email).trim().toLowerCase()
  const name = str(req.body?.name).replace(/\s+/g, ' ').trim()
  const password = str(req.body?.password)
  const errors: Record<string, string> = {}
  if (!name) errors.name = 'Enter their name.'
  else if (name.length > 80) errors.name = 'Use 80 characters or fewer.'
  if (!EMAIL.test(email) || email.length > 160) errors.email = 'Enter an email address like name@company.com.'
  else if (findUserByEmail(email)) errors.email = 'A user with this email address already exists.'
  const problem = passwordProblem(password)
  if (problem) errors.password = problem
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Some fields need attention.', errors })
    return
  }
  const user = await createUser({ email, name, password, mustChange: true })
  res.status(201).json({ user })
})

/** Gives another user a temporary password; they are signed out and must choose a new one. */
adminAuth.post('/users/:id/password', requireUser(), async (req, res) => {
  const id = Number(req.params.id)
  const password = str(req.body?.password)
  if (id === req.user!.id) {
    res.status(400).json({ message: 'Change your own password on the Your account page.' })
    return
  }
  if (!findUserById(id)) {
    res.status(404).json({ message: 'That user no longer exists.' })
    return
  }
  const problem = passwordProblem(password)
  if (problem) {
    res.status(400).json({ message: problem })
    return
  }
  await setPassword(id, password, true)
  endOtherSessions(id)
  res.status(204).end()
})

adminAuth.delete('/users/:id', requireUser(), (req, res) => {
  const id = Number(req.params.id)
  if (id === req.user!.id) {
    res.status(400).json({ message: 'You cannot remove your own account.' })
    return
  }
  if (!findUserById(id)) {
    res.status(404).json({ message: 'That user no longer exists.' })
    return
  }
  if (countUsers() <= 1) {
    res.status(400).json({ message: 'At least one user must remain.' })
    return
  }
  deleteUser(id)
  res.status(204).end()
})
