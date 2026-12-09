import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from './config.ts'

mkdirSync(config.dataDir, { recursive: true })

export const db = new DatabaseSync(path.join(config.dataDir, 'veena.db'))

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS enquiries (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    reference     TEXT NOT NULL UNIQUE,
    created_at    TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'new',
    fields        TEXT NOT NULL,
    artwork_name  TEXT,
    artwork_file  TEXT,
    artwork_type  TEXT,
    artwork_size  INTEGER,
    ip_hash       TEXT,
    email_status  TEXT NOT NULL DEFAULT 'pending',
    email_error   TEXT,
    notes         TEXT NOT NULL DEFAULT ''
  );

  CREATE INDEX IF NOT EXISTS enquiries_created ON enquiries (created_at);
  CREATE INDEX IF NOT EXISTS enquiries_status ON enquiries (status);

  -- What happened to an enquiry: notes, status changes, emails sent.
  CREATE TABLE IF NOT EXISTS enquiry_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    enquiry_id  INTEGER NOT NULL REFERENCES enquiries (id) ON DELETE CASCADE,
    created_at  TEXT NOT NULL,
    kind        TEXT NOT NULL,
    text        TEXT NOT NULL,
    -- The name is copied so the history survives if the user is removed.
    user_name   TEXT
  );
  CREATE INDEX IF NOT EXISTS enquiry_events_enquiry ON enquiry_events (enquiry_id);

  CREATE TABLE IF NOT EXISTS users (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    email                 TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name                  TEXT NOT NULL,
    password_hash         TEXT NOT NULL,
    must_change_password  INTEGER NOT NULL DEFAULT 0,
    created_at            TEXT NOT NULL,
    last_login_at         TEXT
  );

  -- Only a hash of each session token is stored.
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash  TEXT PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at  TEXT NOT NULL,
    expires_at  TEXT NOT NULL
  );

  -- Each editable part of the website is one JSON document. The version
  -- number stops two people overwriting each other's edits.
  CREATE TABLE IF NOT EXISTS content (
    key         TEXT PRIMARY KEY,
    value       TEXT NOT NULL,
    version     INTEGER NOT NULL DEFAULT 1,
    updated_at  TEXT NOT NULL,
    updated_by  TEXT
  );
`)

/** Runs `fn` in a transaction, rolling back if it throws. */
export function transaction<T>(fn: () => T): T {
  db.exec('BEGIN')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

export type StoredArtwork = { name: string; file: string; type: string; size: number }

export function insertEnquiry(input: {
  reference: string
  fields: Record<string, unknown>
  artwork: StoredArtwork | null
  ipHash: string
}): void {
  db.prepare(
    `INSERT INTO enquiries (reference, created_at, fields, artwork_name, artwork_file, artwork_type, artwork_size, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    input.reference,
    new Date().toISOString(),
    JSON.stringify(input.fields),
    input.artwork?.name ?? null,
    input.artwork?.file ?? null,
    input.artwork?.type ?? null,
    input.artwork?.size ?? null,
    input.ipHash,
  )
}

export function referenceExists(reference: string): boolean {
  return db.prepare('SELECT 1 FROM enquiries WHERE reference = ?').get(reference) !== undefined
}

export function setEmailStatus(reference: string, status: 'sent' | 'failed' | 'skipped', error = ''): void {
  db.prepare('UPDATE enquiries SET email_status = ?, email_error = ? WHERE reference = ?').run(status, error || null, reference)
}

export function addEnquiryEvent(reference: string, kind: 'note' | 'status' | 'email', text: string, userName: string | null): void {
  db.prepare(
    `INSERT INTO enquiry_events (enquiry_id, created_at, kind, text, user_name)
     SELECT id, ?, ?, ?, ? FROM enquiries WHERE reference = ?`,
  ).run(new Date().toISOString(), kind, text, userName, reference)
}

export function countEnquiriesSince(isoTime: string): number {
  const row = db.prepare('SELECT COUNT(*) AS n FROM enquiries WHERE created_at >= ?').get(isoTime) as { n: number }
  return row.n
}
