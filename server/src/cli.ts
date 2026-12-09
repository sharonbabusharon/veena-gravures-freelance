// Admin accounts from the command line, for the first account on a new server
// and for when everyone is locked out, and backups on demand.
//
//   npm run admin -- create <email> "<name>"
//   npm run admin -- reset-password <email>
//   npm run admin -- list
//   npm run backup
//
// The password is typed at a hidden prompt (or read from ADMIN_PASSWORD when
// there is no terminal). Accounts made here must choose a new password at
// their first sign-in.

import { countUsers, createUser, endOtherSessions, findUserByEmail, listUsers, passwordProblem, setPassword } from './lib/auth.ts'
import { runBackup } from './lib/backup.ts'

function askHidden(question: string): Promise<string> {
  if (!process.stdin.isTTY) {
    const value = process.env.ADMIN_PASSWORD
    if (!value) throw new Error('No terminal to ask for a password. Set ADMIN_PASSWORD instead.')
    return Promise.resolve(value)
  }
  return new Promise((resolve) => {
    process.stdout.write(question)
    const stdin = process.stdin
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    let input = ''
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false)
          stdin.pause()
          stdin.off('data', onData)
          process.stdout.write('\n')
          resolve(input)
          return
        }
        if (ch === '\u0003') process.exit(130)
        if (ch === '\u007f' || ch === '\b') input = input.slice(0, -1)
        else input += ch
      }
    }
    stdin.on('data', onData)
  })
}

async function newPassword(): Promise<string> {
  for (;;) {
    const password = await askHidden('Temporary password: ')
    const problem = passwordProblem(password)
    if (problem) {
      console.error(problem)
      if (!process.stdin.isTTY) process.exit(1)
      continue
    }
    if (process.stdin.isTTY && (await askHidden('Type it again: ')) !== password) {
      console.error('The passwords do not match.')
      continue
    }
    return password
  }
}

const [command, email, ...nameParts] = process.argv.slice(2)

switch (command) {
  case 'create': {
    const name = nameParts.join(' ').trim()
    if (!email || !name) {
      console.error('Usage: npm run admin -- create <email> "<name>"')
      process.exit(1)
    }
    if (findUserByEmail(email)) {
      console.error(`A user with ${email} already exists. Use reset-password instead.`)
      process.exit(1)
    }
    const user = await createUser({ email, name, password: await newPassword(), mustChange: true })
    console.log(`Created ${user.name} <${user.email}>. They will choose their own password when they first sign in.`)
    break
  }
  case 'reset-password': {
    const row = email ? findUserByEmail(email) : undefined
    if (!row) {
      console.error(email ? `No user with ${email}.` : 'Usage: npm run admin -- reset-password <email>')
      process.exit(1)
    }
    await setPassword(row.id, await newPassword(), true)
    endOtherSessions(row.id)
    console.log(`Password reset for ${row.email}. They are signed out everywhere and will choose a new password at sign-in.`)
    break
  }
  case 'backup': {
    const { snapshot, newFiles, removed, removedFiles } = runBackup()
    console.log(`Database saved to ${snapshot}`)
    console.log(`${newFiles} new attachment(s) copied, ${removed} old snapshot(s) and ${removedFiles} deleted attachment(s) removed.`)
    break
  }
  case 'list': {
    if (!countUsers()) console.log('No users yet.')
    for (const u of listUsers()) console.log(`${u.email}\t${u.name}\tlast sign-in: ${u.lastLoginAt ?? 'never'}`)
    break
  }
  default:
    console.log('Commands:\n  create <email> "<name>"\n  reset-password <email>\n  list')
}
