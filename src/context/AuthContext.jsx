import { useState, useEffect } from 'react'
import { getMe } from '../api/auth'

import { AuthContext } from './authContextValue'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))

  useEffect(() => {
    const token = localStorage.getItem('token')
    let active = true
    if (token) {
      getMe()
        .then((res) => { if (active && localStorage.getItem('token') === token) setUser(res.data) })
        .catch(err => { if (active && err.response?.status === 401 && localStorage.getItem('token') === token) localStorage.removeItem('token') })
        .finally(() => { if (active) setLoading(false) })
    }
    return () => { active = false }
  }, [])

  const login = (token, userData) => {
    localStorage.setItem('token', token)
    setUser(userData)
    setLoading(false)
  }

  const logout = () => {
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

