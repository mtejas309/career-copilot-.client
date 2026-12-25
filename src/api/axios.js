import { endpoints } from './endpoints.js'
import axios from 'axios'

const api = axios.create({
  timeout: 90000,
  baseURL: import.meta.env?.VITE_API_URL || 'http://localhost:3000/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token && ![endpoints.authLogin, endpoints.authSignup, endpoints.authPublicKey].includes(config.url)) config.headers.Authorization = `Bearer ${token}`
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
      window.location.replace('/login')
    }
    return Promise.reject(err)
  }
)

export default api
