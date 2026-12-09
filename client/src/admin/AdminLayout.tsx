import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { site } from '../content/site'
import { api, ApiError, PASSWORD_REQUIRED_EVENT, SIGNED_OUT_EVENT } from './api'
import { PasswordForm } from './Account'
import { SessionContext, useSession, type AdminSession, type AdminUser } from './session'
import { Button, Loading, TextInput, ToastProvider } from './ui'

type SessionResponse = { user: AdminUser; newEnquiries: number }

export function AdminLayout() {
  const [state, setState] = useState<'loading' | 'signed-out' | 'ready' | 'offline'>('loading')
  const [user, setUser] = useState<AdminUser | null>(null)
  const [newEnquiries, setNewEnquiries] = useState(0)

  // Keep the admin panel out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.append(meta)
    return () => meta.remove()
  }, [])

  const refresh = useCallback(async () => {
    try {
      const s = await api<SessionResponse>('/session')
      setUser(s.user)
      setNewEnquiries(s.newEnquiries)
      setState('ready')
    } catch (err) {
      setState((err as ApiError).status === 401 ? 'signed-out' : 'offline')
    }
  }, [])

  useEffect(() => {
    void refresh()
    const signedOut = () => setState('signed-out')
    const passwordRequired = () => setUser((u) => (u ? { ...u, mustChangePassword: true } : u))
    window.addEventListener(SIGNED_OUT_EVENT, signedOut)
    window.addEventListener(PASSWORD_REQUIRED_EVENT, passwordRequired)
    return () => {
      window.removeEventListener(SIGNED_OUT_EVENT, signedOut)
      window.removeEventListener(PASSWORD_REQUIRED_EVENT, passwordRequired)
    }
  }, [refresh])

  // Check for new enquiries every minute while the panel is open and visible.
  useEffect(() => {
    if (state !== 'ready') return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [state, refresh])

  useEffect(() => {
    document.title = `${newEnquiries > 0 ? `(${newEnquiries}) ` : ''}Admin · ${site.brand.name}`
  }, [newEnquiries])

  if (state === 'loading') {
    return (
      <AuthScreen>
        <Loading label="Opening the admin panel" />
      </AuthScreen>
    )
  }
  if (state === 'offline') {
    return (
      <AuthScreen title="The server could not be reached.">
        <p className="text-steel">Check your connection, then try again.</p>
        <Button variant="primary" className="mt-6" onClick={() => void refresh()}>
          Try again
        </Button>
      </AuthScreen>
    )
  }
  if (state === 'signed-out' || !user) {
    return (
      <Login
        onSignedIn={(s) => {
          setUser(s.user)
          setNewEnquiries(s.newEnquiries)
          setState('ready')
        }}
      />
    )
  }
  if (user.mustChangePassword) {
    return (
      <AuthScreen title="Choose your own password.">
        <p className="text-steel">
          Your account was set up with a temporary password. Choose a new one that only you know to continue.
        </p>
        <div className="mt-7">
          <PasswordForm currentLabel="Temporary password" onChanged={(u) => setUser(u)} />
        </div>
      </AuthScreen>
    )
  }

  const session: AdminSession = {
    user,
    newEnquiries,
    setNewEnquiries,
    setUser,
    signOut: async () => {
      await api('/logout', { method: 'POST' }).catch(() => {})
      setState('signed-out')
    },
  }

  return (
    <SessionContext.Provider value={session}>
      <ToastProvider>
        <Shell>
          <Outlet />
        </Shell>
      </ToastProvider>
    </SessionContext.Provider>
  )
}

// ---- Sign in ---------------------------------------------------------------

/**
 * A full-screen sheet with crop marks at its corners, like a proof waiting
 * to be signed off.
 */
function AuthScreen({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-ink px-5 py-12 text-[0.9375rem]">
      <div className="w-full max-w-[26rem]">
        <div className="mb-10 flex items-center justify-center gap-3 text-film">
          <span className="grid h-11 w-11 place-items-center bg-sheet">
            <img src={site.brand.logo} alt="" width={40} height={40} className="h-10 w-10 object-contain" />
          </span>
          <span className="leading-none">
            <span className="display block text-[1.3rem]">{site.brand.name}</span>
            <span className="label mt-1.5 block text-[0.5625rem] text-film/55">Admin</span>
          </span>
        </div>
        <div className="relative bg-sheet text-ink">
          <CropMarks />
          <div className="control-bar" />
          <div className="p-7 sm:p-9">
            {title && <h1 className="display mb-4 text-[1.9rem] leading-tight">{title}</h1>}
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

function CropMarks() {
  const mark = 'absolute h-5 w-5 border-film/40'
  return (
    <div aria-hidden="true">
      <span className={`${mark} -top-7 -left-7 border-r border-b`} />
      <span className={`${mark} -top-7 -right-7 border-b border-l`} />
      <span className={`${mark} -bottom-7 -left-7 border-t border-r`} />
      <span className={`${mark} -right-7 -bottom-7 border-t border-l`} />
    </div>
  )
}

function Login({ onSignedIn }: { onSignedIn: (s: SessionResponse) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email address and password.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      onSignedIn(await api<SessionResponse>('/login', { method: 'POST', body: { email, password } }))
    } catch (err) {
      setError((err as ApiError).message)
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthScreen title="Sign in">
      <form onSubmit={submit} noValidate className="space-y-5">
        {error && (
          <p role="alert" className="border-l-2 border-signal bg-film px-4 py-3 text-[0.875rem]">
            {error}
          </p>
        )}
        <TextInput label="Email address" type="email" autoComplete="username" value={email} onValue={setEmail} autoFocus />
        <TextInput label="Password" type="password" autoComplete="current-password" value={password} onValue={setPassword} />
        <Button type="submit" variant="primary" busy={busy} className="w-full">
          Sign in
        </Button>
      </form>
      <p className="mt-6 text-[0.8125rem] leading-relaxed text-steel">
        Forgotten your password? Another admin can give you a temporary one from the Users page.
      </p>
    </AuthScreen>
  )
}

// ---- Shell -----------------------------------------------------------------

function Shell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-film text-[0.9375rem] lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a href="#admin-main" className="label fixed top-3 left-3 z-50 -translate-y-24 bg-signal px-4 py-3 text-white focus:translate-y-0">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col overflow-y-auto bg-ink text-film lg:flex">
        <div className="control-bar shrink-0" />
        <div className="px-6 pt-7 pb-8">
          <PanelBrand />
        </div>
        <Navigation />
        <AccountFooter />
      </aside>

      {/* Mobile bar */}
      <div className="sticky top-0 z-40 bg-ink text-film lg:hidden">
        <div className="control-bar" />
        <div className="flex items-center justify-between px-5 py-3.5">
          <PanelBrand />
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-nav"
            onClick={() => setMenuOpen((o) => !o)}
            className="label flex h-10 items-center gap-2 px-2 text-film"
          >
            {menuOpen ? 'Close' : 'Menu'}
            <span aria-hidden="true" className="flex w-4 flex-col gap-1">
              <span className={`h-px bg-current transition-transform ${menuOpen ? 'translate-y-[2.5px] rotate-45' : ''}`} />
              <span className={`h-px bg-current transition-transform ${menuOpen ? '-translate-y-[2.5px] -rotate-45' : ''}`} />
            </span>
          </button>
        </div>
        {menuOpen && (
          <div id="admin-mobile-nav" className="max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-film/10 pb-2">
            <Navigation />
            <AccountFooter />
          </div>
        )}
      </div>

      <main id="admin-main" tabIndex={-1} className="min-w-0 px-5 py-8 outline-none sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-[76rem]">{children}</div>
      </main>
    </div>
  )
}

function PanelBrand() {
  return (
    <Link to="/admin" className="flex items-center gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center bg-sheet">
        <img src={site.brand.logo} alt="" width={32} height={32} className="h-8 w-8 object-contain" />
      </span>
      <span className="leading-none">
        <span className="display block text-[1.1rem] whitespace-nowrap">{site.brand.name}</span>
        <span className="label mt-1 block text-[0.5625rem] text-film/55">Admin</span>
      </span>
    </Link>
  )
}

const CONTENT_LINKS = [
  { to: '/admin/content/site', label: 'Company details' },
  { to: '/admin/content/products', label: 'Products' },
  { to: '/admin/content/industries', label: 'Industries' },
  { to: '/admin/content/insights', label: 'Insights' },
  { to: '/admin/content/process', label: 'Process' },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `relative flex items-center justify-between gap-3 px-6 py-2.5 transition-colors ${
    isActive ? 'bg-ink-2 text-white before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-signal' : 'text-film/75 hover:bg-ink-2/60 hover:text-white'
  }`
}

function Navigation() {
  const { newEnquiries } = useSession()
  const { pathname } = useLocation()
  const onEnquiries = pathname === '/admin' || pathname === '/admin/' || pathname.startsWith('/admin/enquiries')
  return (
    <nav aria-label="Admin" className="flex-1 space-y-7 pb-8">
      <ul>
        <li>
          <NavLink to="/admin" className={() => navClass({ isActive: onEnquiries })} aria-current={onEnquiries ? 'page' : undefined}>
            <span>Enquiries</span>
            {newEnquiries > 0 && (
              <span className="min-w-6 bg-signal px-1.5 py-0.5 text-center text-[0.75rem] font-bold text-white" aria-label={`${newEnquiries} new`}>
                {newEnquiries}
              </span>
            )}
          </NavLink>
        </li>
      </ul>
      <div>
        <p className="label px-6 pb-2 text-[0.625rem] text-film/45">Website content</p>
        <ul>
          {CONTENT_LINKS.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} className={navClass}>
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="label px-6 pb-2 text-[0.625rem] text-film/45">Settings</p>
        <ul>
          <li>
            <NavLink to="/admin/users" className={navClass}>
              Users
            </NavLink>
          </li>
          <li>
            <NavLink to="/admin/account" className={navClass}>
              Your account
            </NavLink>
          </li>
        </ul>
      </div>
    </nav>
  )
}

function AccountFooter() {
  const { user, signOut } = useSession()
  return (
    <div className="border-t border-film/10 px-6 py-5">
      <p className="truncate text-[0.875rem] text-white">{user.name}</p>
      <p className="truncate text-[0.8125rem] text-film/55">{user.email}</p>
      <div className="mt-4 flex items-center gap-5 text-[0.8125rem]">
        <button type="button" onClick={() => void signOut()} className="text-film/80 underline-offset-4 hover:text-white hover:underline">
          Sign out
        </button>
        <a href="/" target="_blank" rel="noreferrer" className="text-film/80 underline-offset-4 hover:text-white hover:underline">
          View website<span className="sr-only"> (opens in a new tab)</span> ↗
        </a>
      </div>
    </div>
  )
}
