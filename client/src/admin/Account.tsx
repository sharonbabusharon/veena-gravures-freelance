import { useState, type FormEvent } from 'react'
import { api, type ApiError } from './api'
import { useSession, type AdminUser } from './session'
import { Button, PageHeader, Panel, TextInput, useToast } from './ui'

const MIN = 12

export function PasswordForm({ currentLabel = 'Current password', onChanged }: { currentLabel?: string; onChanged: (user: AdminUser) => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (!current) found.current = 'Enter your current password.'
    if (next.length < MIN) found.next = `Use at least ${MIN} characters. A short phrase is easier to remember than a jumble.`
    else if (repeat !== next) found.repeat = 'The two new passwords do not match.'
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      const { user } = await api<{ user: AdminUser }>('/account/password', { method: 'POST', body: { current, next } })
      setCurrent('')
      setNext('')
      setRepeat('')
      onChanged(user)
    } catch (err) {
      const e = err as ApiError
      setErrors(Object.keys(e.errors).length ? e.errors : { current: e.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <TextInput label={currentLabel} type="password" autoComplete="current-password" value={current} onValue={setCurrent} error={errors.current} />
      <TextInput
        label="New password"
        type="password"
        autoComplete="new-password"
        value={next}
        onValue={setNext}
        error={errors.next}
        hint={`At least ${MIN} characters.`}
      />
      <TextInput label="New password again" type="password" autoComplete="new-password" value={repeat} onValue={setRepeat} error={errors.repeat} />
      <Button type="submit" variant="primary" busy={busy}>
        Change password
      </Button>
    </form>
  )
}

export function Account() {
  const { user, setUser } = useSession()
  const toast = useToast()
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Settings" title="Your account" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <Panel title="Change password">
          <div className="max-w-md">
            <PasswordForm
              onChanged={(u) => {
                setUser(u)
                toast('Password changed. Other browsers where you were signed in have been signed out.')
              }}
            />
          </div>
        </Panel>
        <Panel title="Signed in as">
          <p className="font-semibold">{user.name}</p>
          <p className="text-steel">{user.email}</p>
          <p className="mt-5 text-[0.875rem] leading-relaxed text-steel">
            You stay signed in on this browser for a week of inactivity. Sign out on shared computers.
          </p>
        </Panel>
      </div>
    </div>
  )
}
