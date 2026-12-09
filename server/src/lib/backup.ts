// Backups of everything the site stores, in BACKUP_DIR:
//
//   database/veena-2026-12-03-21-00.db   a snapshot of the database (the newest BACKUP_KEEP are kept)
//   enquiry-files/                       a copy of the attachments those snapshots refer to
//
// Snapshots are taken while the site keeps running. Attachments never change
// once stored, so only new ones are copied each time. A deleted enquiry's
// attachment stays only until the last snapshot that includes it is removed,
// so restoring any kept snapshot finds its files and deleted ones do not
// linger. In production a backup runs automatically about once a day;
// `npm run backup` runs one now.
//
// These copies sit on the same server as the site. They protect against
// mistakes and a damaged database, not against losing the server itself:
// copy BACKUP_DIR somewhere else as well (see the README).

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from '../config.ts'
import { db } from '../db.ts'

const SNAPSHOT = /^veena-[\d-]+\.db$/

function snapshotDir() {
  return path.join(config.backup.dir, 'database')
}

/** Attachment names the given snapshots refer to, or null if one cannot be read (then nothing is removed). */
function referencedFiles(dbDir: string, snapshots: string[]): Set<string> | null {
  const names = new Set<string>()
  for (const name of snapshots) {
    try {
      const snap = new DatabaseSync(path.join(dbDir, name), { readOnly: true })
      try {
        const rows = snap.prepare('SELECT artwork_file FROM enquiries WHERE artwork_file IS NOT NULL').all()
        for (const row of rows) names.add(String(row.artwork_file))
      } finally {
        snap.close()
      }
    } catch (err) {
      console.error(`Backup: could not read ${name}, so no attachment copies were removed.`, err)
      return null
    }
  }
  return names
}

export function runBackup(): { snapshot: string; newFiles: number; removed: number; removedFiles: number } {
  const dbDir = snapshotDir()
  const filesDir = path.join(config.backup.dir, 'enquiry-files')
  mkdirSync(dbDir, { recursive: true })
  mkdirSync(filesDir, { recursive: true })

  // UTC, to the minute: veena-2026-12-03-21-00.db
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
  const snapshot = path.join(dbDir, `veena-${stamp}.db`)
  rmSync(snapshot, { force: true })
  // A complete, consistent copy, even while enquiries are being written.
  db.prepare('VACUUM INTO ?').run(snapshot)

  let newFiles = 0
  const source = path.join(config.dataDir, 'enquiry-files')
  if (existsSync(source)) {
    for (const name of readdirSync(source)) {
      const target = path.join(filesDir, name)
      if (existsSync(target)) continue
      copyFileSync(path.join(source, name), target)
      newFiles++
    }
  }

  const snapshots = readdirSync(dbDir).filter((f) => SNAPSHOT.test(f)).sort()
  const old = snapshots.slice(0, Math.max(0, snapshots.length - config.backup.keep))
  for (const f of old) rmSync(path.join(dbDir, f))

  // Drop copies of attachments that are gone from the site and from every kept snapshot.
  let removedFiles = 0
  const needed = referencedFiles(dbDir, snapshots.slice(old.length))
  if (needed) {
    const live = new Set(existsSync(source) ? readdirSync(source) : [])
    for (const name of readdirSync(filesDir)) {
      if (needed.has(name) || live.has(name)) continue
      rmSync(path.join(filesDir, name), { force: true })
      removedFiles++
    }
  }

  return { snapshot, newFiles, removed: old.length, removedFiles }
}

function latestSnapshotAge(): number {
  const dir = snapshotDir()
  if (!existsSync(dir)) return Infinity
  const times = readdirSync(dir)
    .filter((f) => SNAPSHOT.test(f))
    .map((f) => statSync(path.join(dir, f)).mtimeMs)
  return times.length ? Date.now() - Math.max(...times) : Infinity
}

/** Checks every hour and backs up when the newest snapshot is a day old, so restarts do not skip a day. */
export function scheduleBackups(): void {
  const DAY = 24 * 60 * 60 * 1000
  const check = () => {
    if (latestSnapshotAge() < DAY) return
    try {
      const { snapshot, newFiles, removed, removedFiles } = runBackup()
      console.log(
        `Backup saved: ${path.basename(snapshot)}, ${newFiles} new attachment(s), ` +
          `${removed} old snapshot(s) and ${removedFiles} deleted attachment(s) removed.`,
      )
    } catch (err) {
      console.error('Backup failed.', err)
    }
  }
  setTimeout(check, 60_000).unref()
  setInterval(check, 60 * 60 * 1000).unref()
}
