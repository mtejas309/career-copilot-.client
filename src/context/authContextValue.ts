import { createContext, useContext } from 'react'

export interface SessionUser {
  id: number
  email: string
  name: string
  role: 'admin' | 'user'
}
export interface AuthState {
  user: SessionUser | null | undefined
  loading: boolean
  error: string
  retry: () => Promise<unknown>
  login: (token: string, user: SessionUser) => void
  logout: () => Promise<boolean>
}
export const AuthContext = createContext<AuthState | null>(null)
export function useAuth(): AuthState {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth requires AuthProvider')
  return auth
}
