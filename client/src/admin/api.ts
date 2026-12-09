import { useCallback, useEffect, useRef, useState } from 'react'

export class ApiError extends Error {
  status: number
  problems: string[]
  errors: Record<string, string>
  code?: string

  constructor(status: number, body: { message?: string; problems?: string[]; errors?: Record<string, string>; code?: string }) {
    super(body.message ?? (status === 0 ? 'The server could not be reached. Check your connection.' : 'Something went wrong.'))
    this.status = status
    this.problems = body.problems ?? []
    this.errors = body.errors ?? {}
    this.code = body.code
  }
}

/** Fired when the server says the session has ended, so the panel shows the sign-in screen. */
export const SIGNED_OUT_EVENT = 'veena-admin:signed-out'
export const PASSWORD_REQUIRED_EVENT = 'veena-admin:password-required'

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/admin${path}`, {
      method: options.method ?? 'GET',
      credentials: 'same-origin',
      headers: options.body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, {})
  }
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const error = new ApiError(res.status, data)
    if (res.status === 401 && path !== '/login') window.dispatchEvent(new Event(SIGNED_OUT_EVENT))
    if (error.code === 'password_change_required') window.dispatchEvent(new Event(PASSWORD_REQUIRED_EVENT))
    throw error
  }
  return data as T
}

/** Loads `path` and reloads it on demand. Pass null to skip loading. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [loading, setLoading] = useState(path !== null)
  const latest = useRef(0)

  const load = useCallback(async () => {
    if (path === null) return
    const request = ++latest.current
    setLoading(true)
    try {
      const result = await api<T>(path)
      if (request === latest.current) {
        setData(result)
        setError(null)
      }
    } catch (err) {
      if (request === latest.current) setError(err as ApiError)
    } finally {
      if (request === latest.current) setLoading(false)
    }
  }, [path])

  useEffect(() => {
    void load()
  }, [load])

  return { data, setData, error, loading, reload: load }
}
