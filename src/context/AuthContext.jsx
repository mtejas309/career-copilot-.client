import { useState, useEffect } from 'react'
import { queries, readResource } from '../api/query'
import { endpoints } from '../api/endpoints'

import { AuthContext } from './authContextValue'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))

  useEffect(() => {
    const token = localStorage.getItem('token')
    let active = true
    if (token) {
      readResource(endpoints.authMe)
        .then((res) => { if (active && localStorage.getItem('token') === token) setUser(res.data) })
        .catch(err => { if (active && err.response?.status === 401 && localStorage.getItem('token') === token) localStorage.removeItem('token') })
        .finally(() => { if (active) setLoading(false) })
    }
    return () => { active = false }
  }, [])

  useEffect(() => {
    function syncSession(event) {
      if (event.key === 'token' || event.key === null) {
        queries.clear()
        window.location.reload()
      }
    }
    window.addEventListener('storage', syncSession)
    return () => window.removeEventListener('storage', syncSession)
  }, [])

  const login = (token, userData) => {
    queries.clear()
    localStorage.setItem('token', token)
    setUser(userData)
    setLoading(false)
  }

  const logout = () => {
    queries.clear()
    localStorage.removeItem('token')
    setUser(null)
    setLoading(false)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}
