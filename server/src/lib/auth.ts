import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { config } from '../config.ts'
import { db } from '../db.ts'

// ---- Passwords -------------------------------------------------------------

const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
export const PASSWORD_MIN_LENGTH = 12

function scrypt(password: string, salt: Buffer, keylen: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password, salt, keylen, options, (err, key) => (err ? reject(err) : resolve(key))),
  )
}

/** Stored as scrypt$N$r$p$salt$hash so the cost can be raised later. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await scrypt(password.normalize('NFKC'), salt, 64, SCRYPT)
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), key.toString('base64')].join('$')
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, salt, hash] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !hash) return false
  const expected = Buffer.from(hash, 'base64')
  const key = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: SCRYPT.maxmem,
  })
  return timingSafeEqual(key, expected)
}

/** Used when the email is unknown, so a failed login takes the same time either way. */
let dummyHash: string | null = null
export async function burnPasswordCheck(password: string): Promise<void> {
  dummyHash ??= await hashPassword(randomBytes(16).toString('hex'))
  await verifyPassword(password, dummyHash)
}

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Use at least ${PASSWORD_MIN_LENGTH} characters.`
  if (password.length > 200) return 'Use 200 characters or fewer.'
  return null
}

// ---- Users -----------------------------------------------------------------

export type User = { id: number; email: string; name: string; mustChangePassword: boolean }

type UserRow = {
  id: number
  email: string
  name: string
  password_hash: string
  must_change_password: number
  created_at: string
  last_login_at: string | null
}

function toUser(row: UserRow): User {
  return { id: row.id, email: row.email, name: row.name, mustChangePassword: row.must_change_password === 1 }
}

export function findUserByEmail(email: string): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim()) as UserRow | undefined
}

export function findUserById(id: number): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined
}

export function listUsers() {
  const rows = db.prepare('SELECT * FROM users ORDER BY name COLLATE NOCASE').all() as UserRow[]
  return rows.map((r) => ({ ...toUser(r), createdAt: r.created_at, lastLoginAt: r.last_login_at }))
}

export function countUsers(): number {
  return (db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n
}

export async function createUser(input: { email: string; name: string; password: string; mustChange: boolean }): Promise<User> {
  const hash = await hashPassword(input.password)
  const result = db
    .prepare('INSERT INTO users (email, name, password_hash, must_change_password, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(input.email.trim().toLowerCase(), input.name.trim(), hash, input.mustChange ? 1 : 0, new Date().toISOString())
  return toUser(findUserById(Number(result.lastInsertRowid))!)
}

export async function setPassword(userId: number, password: string, mustChange = false): Promise<void> {
  const hash = await hashPassword(password)
  db.prepare('UPDATE users SET password_hash = ?, must_change_password = ? WHERE id = ?').run(hash, mustChange ? 1 : 0, userId)
}

export function deleteUser(id: number): void {
  db.prepare('DELETE FROM users WHERE id = ?').run(id)
}

// ---- Sessions --------------------------------------------------------------

export const SESSION_COOKIE = 'vfp_admin'
const SESSION_DAYS = 7
const DAY = 24 * 60 * 60 * 1000

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function setSessionCookie(res: Response, token: string, expires: Date) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProduction,
    path: '/api/admin',
    expires,
  })
}

export function startSession(res: Response, userId: number): void {
  const token = randomBytes(32).toString('base64url')
  const now = new Date()
  const expires = new Date(now.getTime() + SESSION_DAYS * DAY)
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    tokenHash(token),
    userId,
    now.toISOString(),
    expires.toISOString(),
  )
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now.toISOString(), userId)
  setSessionCookie(res, token, expires)
}

export function endSession(req: Request, res: Response): void {
  const token = readCookie(req, SESSION_COOKIE)
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
  res.clearCookie(SESSION_COOKIE, { path: '/api/admin' })
}

/** Signs a user out everywhere, optionally keeping the current session. */
export function endOtherSessions(userId: number, req?: Request): void {
  const keep = req ? readCookie(req, SESSION_COOKIE) : null
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(userId, keep ? tokenHash(keep) : '')
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie
  if (!header) return null
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq > 0 && part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim())
  }
  return null
}

/** The signed-in user for this request, renewing the session when it is past halfway. */
function sessionUser(req: Request, res: Response): User | null {
  const token = readCookie(req, SESSION_COOKIE)
  if (!token) return null
  const hash = tokenHash(token)
  const row = db
    .prepare(
      `SELECT s.expires_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
    )
    .get(hash) as (UserRow & { expires_at: string }) | undefined
  if (!row) return null
  const expires = new Date(row.expires_at).getTime()
  if (expires <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash)
    return null
  }
  if (expires - Date.now() < (SESSION_DAYS * DAY) / 2) {
    const renewed = new Date(Date.now() + SESSION_DAYS * DAY)
    db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(renewed.toISOString(), hash)
    setSessionCookie(res, token, renewed)
  }
  return toUser(row)
}

declare global {
  namespace Express {
    interface Request {
      user?: User
    }
  }
}

/**
 * Guards the admin API. Changes must come from the admin panel itself: a JSON
 * body (which other sites cannot send without permission) and, when the
 * browser says where the request came from, this site's own origin.
 */
export function requireUser(options: { allowPasswordChangePending?: boolean } = {}) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!['GET', 'HEAD'].includes(req.method)) {
      const origin = req.get('origin')
      if (config.isProduction && origin !== config.origin) {
        res.status(403).json({ message: 'This request did not come from the admin panel.' })
        return
      }
      if (req.headers['content-length'] && !req.is('application/json')) {
        res.status(415).json({ message: 'Send JSON.' })
        return
      }
    }
    const user = sessionUser(req, res)
    if (!user) {
      res.status(401).json({ message: 'Sign in to continue.' })
      return
    }
    if (user.mustChangePassword && !options.allowPasswordChangePending) {
      res.status(403).json({ message: 'Choose a new password to continue.', code: 'password_change_required' })
      return
    }
    req.user = user
    next()
  }
}

export function sessionInfo(req: Request, res: Response): User | null {
  return sessionUser(req, res)
}

// Expired sessions are removed once a day.
setInterval(() => {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString())
}, DAY).unref()

// ---- Login throttling ------------------------------------------------------

const WINDOW = 15 * 60 * 1000
const failures = new Map<string, number[]>()

function recent(key: string): number[] {
  const now = Date.now()
  const times = (failures.get(key) ?? []).filter((t) => now - t < WINDOW)
  if (times.length) failures.set(key, times)
  else failures.delete(key)
  return times
}

/** Too many failed sign-ins from this address, or for this account, in 15 minutes. */
export function loginBlocked(ipHash: string, email: string): boolean {
  return recent(`ip:${ipHash}`).length >= 10 || recent(`email:${email.toLowerCase()}`).length >= 5
}

export function recordLoginFailure(ipHash: string, email: string): void {
  for (const key of [`ip:${ipHash}`, `email:${email.toLowerCase()}`]) {
    failures.set(key, [...recent(key), Date.now()])
  }
}

export function clearLoginFailures(email: string): void {
  failures.delete(`email:${email.toLowerCase()}`)
}
