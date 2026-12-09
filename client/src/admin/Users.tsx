import { useState, type FormEvent } from 'react'
import { api, useApi, type ApiError } from './api'
import { useSession } from './session'
import { Button, ConfirmDialog, ErrorState, Loading, PageHeader, Panel, TextInput, formatWhen, useToast } from './ui'

type UserRow = { id: number; email: string; name: string; createdAt: string; lastLoginAt: string | null; mustChangePassword: boolean }

/** A readable temporary password: four groups of letters and digits. */
function temporaryPassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join('')
  return s.match(/.{4}/g)!.join('-')
}

export function Users() {
  const { user: me } = useSession()
  const toast = useToast()
  const { data, error, loading, reload } = useApi<{ users: UserRow[] }>('/users')
  const [removing, setRemoving] = useState<UserRow | null>(null)
  const [resetting, setResetting] = useState<{ user: UserRow; password: string } | null>(null)
  const [resetDone, setResetDone] = useState<{ name: string; password: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function remove() {
    if (!removing) return
    setBusy(true)
    try {
      await api(`/users/${removing.id}`, { method: 'DELETE' })
      toast(`${removing.name} can no longer sign in.`)
      setRemoving(null)
      void reload()
    } catch (err) {
      toast((err as ApiError).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function reset() {
    if (!resetting) return
    setBusy(true)
    try {
      await api(`/users/${resetting.user.id}/password`, { method: 'POST', body: { password: resetting.password } })
      setResetDone({ name: resetting.user.name, password: resetting.password })
      setResetting(null)
      void reload()
    } catch (err) {
      toast((err as ApiError).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Settings" title="Users" />
      {resetDone && (
        <div className="border-l-2 border-plate-c bg-sheet p-5 text-[0.875rem]" role="status">
          <p className="font-semibold">{resetDone.name} has a new temporary password.</p>
          <p className="mt-1 text-steel">Give it to them. They have been signed out and will choose their own password at their next sign-in.</p>
          <p className="mt-3 font-mono text-[0.9375rem] tracking-wide select-all">{resetDone.password}</p>
        </div>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel title="People who can sign in">
          {loading && !data ? (
            <Loading />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : (
            <ul className="-my-3 divide-y divide-ink/10">
              {data!.users.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {u.name}
                      {u.id === me.id && <span className="ml-2 text-[0.8125rem] font-normal text-steel">(you)</span>}
                    </p>
                    <p className="truncate text-[0.875rem] text-steel">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-5">
                    <p className="text-[0.8125rem] text-steel">
                      {u.mustChangePassword && !u.lastLoginAt
                        ? 'Not signed in yet'
                        : u.lastLoginAt
                          ? `Last signed in ${formatWhen(u.lastLoginAt).toLowerCase()}`
                          : 'Never signed in'}
                    </p>
                    {u.id !== me.id && (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => setResetting({ user: u, password: temporaryPassword() })}>
                          Reset password
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setRemoving(u)}>
                          Remove
                        </Button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <AddUser onAdded={reload} />
      </div>

      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? ''}?`}
        confirmLabel="Remove user"
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      >
        They will be signed out and will not be able to sign in again. Their notes on enquiries stay in the history.
      </ConfirmDialog>

      <ConfirmDialog
        open={resetting !== null}
        title={`Reset the password for ${resetting?.user.name ?? ''}?`}
        confirmLabel="Reset password"
        busy={busy}
        onConfirm={() => void reset()}
        onCancel={() => setResetting(null)}
      >
        They will be signed out everywhere and given a temporary password, shown on the next screen, to sign in with.
      </ConfirmDialog>
    </div>
  )
}

function AddUser({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState(temporaryPassword)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState<{ name: string; email: string; password: string } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      await api('/users', { method: 'POST', body: { name, email, password } })
      setAdded({ name, email, password })
      setName('')
      setEmail('')
      setPassword(temporaryPassword())
      onAdded()
    } catch (err) {
      const e = err as ApiError
      setErrors(Object.keys(e.errors).length ? e.errors : { name: e.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Add a user">
      {added && (
        <div className="mb-6 border-l-2 border-plate-c bg-film p-4 text-[0.875rem]" role="status">
          <p className="font-semibold">{added.name} has been added.</p>
          <p className="mt-1 text-steel">
            Send them the address of this page, their email address and this temporary password. They will choose their own when
            they first sign in.
          </p>
          <p className="mt-3 font-mono text-[0.9375rem] tracking-wide select-all">{added.password}</p>
        </div>
      )}
      <form onSubmit={submit} noValidate className="space-y-5">
        <TextInput label="Name" value={name} onValue={setName} error={errors.name} autoComplete="off" />
        <TextInput label="Email address" type="email" value={email} onValue={setEmail} error={errors.email} autoComplete="off" />
        <TextInput
          label="Temporary password"
          value={password}
          onValue={setPassword}
          error={errors.password}
          autoComplete="off"
          hint="Generated for you. They must change it at their first sign-in."
        />
        <Button type="submit" variant="primary" busy={busy}>
          Add user
        </Button>
      </form>
    </Panel>
  )
}
