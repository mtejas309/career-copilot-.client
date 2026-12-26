import type { ReactNode } from 'react'
import type { AuthState, SessionUser } from './authContextValue'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queries } from '../api/query'
import { endpoints } from '../api/endpoints'
import { renew, revoke } from '../api/axios'
import { marker, changeSession, currentToken } from '../api/session'
import { getMe } from '../api/auth'
import { apiMessage } from '../api/errors'
import { AuthContext } from './authContextValue'

const sessionKey = [endpoints.authMe]

export function AuthProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(() => Boolean(localStorage.getItem(marker)))
  const session = useQuery<SessionUser>({
    queryKey: sessionKey,
    queryFn: async ({ signal }) => {
      if (!currentToken()) await renew()
      const { data } = await getMe(signal)
      if (!data?.id) throw new Error('Missing session user')
      return data
    },
    enabled: signedIn,
    staleTime: Infinity,
  })

  useEffect(() => {
    localStorage.removeItem('token')
    function syncSession(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === marker || event.key === null)) {
        queries.clear()
        window.location.reload()
      }
    }
    window.addEventListener('storage', syncSession)
    return () => window.removeEventListener('storage', syncSession)
  }, [])

  function login(token: string, user: SessionUser) {
    if (!token || !user?.id) throw new Error('Invalid session response')
    changeSession(token)
    queries.clear()
    queries.setQueryData(sessionKey, user)
    setSignedIn(true)
  }

  async function logout() {
    try {
      await revoke()
    } catch {
      window.alert('Sign out failed. Check your connection and try again.')
      return false
    }
    changeSession(null)
    setSignedIn(false)
    queries.clear()
    return true
  }

  const value: AuthState = {
    user: signedIn ? session.data : null,
    loading: signedIn && session.isFetching,
    error:
      signedIn && session.error ? apiMessage(session.error, 'Could not verify your session.') : '',
    retry: session.refetch,
    login,
    logout,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
