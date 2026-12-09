import { createContext, useContext } from 'react'

export type AdminUser = { id: number; email: string; name: string; mustChangePassword: boolean }

export type AdminSession = {
  user: AdminUser
  newEnquiries: number
  setNewEnquiries: (n: number) => void
  setUser: (user: AdminUser) => void
  signOut: () => Promise<void>
}

export const SessionContext = createContext<AdminSession | null>(null)

export function useSession(): AdminSession {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession must be used inside the admin layout')
  return session
}
