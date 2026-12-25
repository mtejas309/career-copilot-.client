import { queries } from './queryClient.js'
import { endpoints } from './endpoints.js'
import axios from 'axios'

const api = axios.create({
  timeout: 90000,
  baseURL: import.meta.env?.VITE_API_URL || 'http://localhost:3000/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  // Validate the resolved request before attaching credentials, including baseURL overrides.
  const base = new URL(api.defaults.baseURL, window.location.origin)
  const target = new URL(api.getUri(config), window.location.origin)
  const prefix = base.pathname.replace(/\/$/, '') + '/'
  if (target.origin !== base.origin || !target.pathname.startsWith(prefix) ||
      target.username || target.password || (import.meta.env?.PROD && target.protocol !== 'https:')) {
    throw new Error('Invalid API destination')
  }
  const token = localStorage.getItem('token')
  const path = '/' + target.pathname.slice(prefix.length).replace(/\/$/, '')
  const isPublic = [endpoints.authLogin, endpoints.authSignup, endpoints.authPublicKey].includes(path)
  if (isPublic) config.headers.delete('Authorization')
  else if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const token = localStorage.getItem('token')
    if (
      err.response?.status === 401 &&
      token &&
      err.config?.headers?.Authorization === `Bearer ${token}` &&
      ![endpoints.authLogin, endpoints.authSignup].includes(err.config?.url)
    ) {
      localStorage.removeItem('token')
      queries.clear()
      // Let the route guard preserve the requested page when the expired session is gone.
      if (window.location.pathname.startsWith('/dashboard')) window.location.reload()
      else window.location.replace('/login')
    }
    return Promise.reject(err)
  }
)

export default api
