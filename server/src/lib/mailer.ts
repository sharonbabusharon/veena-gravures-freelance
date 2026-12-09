import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import nodemailer from 'nodemailer'
import type { SendMailOptions } from 'nodemailer'
import { config } from '../config.ts'

/*
  Two transports:
  - smtp: real delivery through the configured account.
  - file: each message is written to DATA_DIR/outbox as an .eml file, which
    any mail program can open. Used for development and testing, so no test
    email ever leaves the machine.
*/

const transporter =
  config.mail.transport === 'smtp'
    ? nodemailer.createTransport({
        host: config.mail.smtp.host,
        port: config.mail.smtp.port,
        secure: config.mail.smtp.secure,
        auth: config.mail.smtp.user ? { user: config.mail.smtp.user, pass: config.mail.smtp.pass } : undefined,
      })
    : nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' })

export async function sendMail(message: SendMailOptions): Promise<void> {
  const info = await transporter.sendMail({ from: config.mail.from, ...message })
  if (config.mail.transport === 'file') {
    const outbox = path.join(config.dataDir, 'outbox')
    await mkdir(outbox, { recursive: true })
    let first: unknown = message.to
    while (Array.isArray(first)) first = first[0]
    const address =
      typeof first === 'string' ? first : ((first as { address?: string } | undefined)?.address ?? 'unknown')
    const to = address.replace(/[^\w.@-]+/g, '_')
    const name = `${new Date().toISOString().replace(/[:.]/g, '-')}_${to}.eml`
    await writeFile(path.join(outbox, name), (info as { message: Buffer }).message)
  }
}

/** Confirms the SMTP account accepts a connection, at start-up. */
export async function verifyMailer(): Promise<void> {
  if (config.mail.transport !== 'smtp') return
  try {
    await transporter.verify()
    console.log('SMTP connection verified.')
  } catch (err) {
    console.error('SMTP connection failed:', (err as Error).message)
  }
}
