import {
  currentToken,
  changeSession,
  generation,
  marker,
  replaceAccess,
  sessionLock,
} from './session.js'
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
  if (
    target.origin !== base.origin ||
    !target.pathname.startsWith(prefix) ||
    target.username ||
    target.password ||
    (import.meta.env?.PROD && target.protocol !== 'https:')
  ) {
    throw new Error('Invalid API destination')
  }
  const token = currentToken()
  const path = '/' + target.pathname.slice(prefix.length).replace(/\/$/, '')
  const isPublic = [
    endpoints.authLogin,
    endpoints.authSignup,
    endpoints.authPublicKey,
    '/auth/refresh',
  ].includes(path)
  config.withCredentials = path.startsWith('/auth/')
  config.sessionEpoch = generation()
  config.sessionMarker = localStorage.getItem(marker)
  if (isPublic) config.headers.delete('Authorization')
  else if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

let pending
export function renew() {
  const before = generation()
  const key = localStorage.getItem(marker)
  if (pending?.before === before) return pending.promise
  const promise = sessionLock(async () => {
    if (before !== generation() || key !== localStorage.getItem(marker))
      throw new Error('Session changed')
    const { data } = await api.post('/auth/refresh', {}, { headers: { 'X-Session': '1' } })
    if (before !== generation() || key !== localStorage.getItem(marker))
      throw new Error('Session changed')
    replaceAccess(data.token)
  })
    .catch((error) => {
      if (
        before === generation() &&
        key === localStorage.getItem(marker) &&
        error.response?.status === 401
      ) {
        changeSession(null)
        queries.clear()
        window.location.reload()
      }
      throw error
    })
    .finally(() => {
      if (pending?.promise === promise) pending = undefined
    })
  pending = { before, promise }
  return promise
}

export function revoke() {
  return sessionLock(() => api.post('/auth/logout', {}, { headers: { 'X-Session': '1' } }))
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const config = err.config
    if (
      err.response?.status !== 401 ||
      !config?.headers?.Authorization ||
      config.retried ||
      config.sessionMarker !== localStorage.getItem(marker) ||
      config.sessionEpoch !== generation() ||
      config.url === '/auth/logout'
    )
      throw err
    config.retried = true
    if (config.headers.Authorization === 'Bearer ' + currentToken()) await renew()
    if (config.sessionEpoch !== generation() || !currentToken()) throw err
    return api.request(config)
  },
)

export default api
