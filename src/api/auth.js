import { endpoints } from './endpoints.js'
import api from './axios.js'
import { AuthProtectionError, encryptAuth } from './authEncryption.js'

export function createAuthService(client, flag, production) {
  async function submit(path, fields) {
    if (production && (location.protocol !== 'https:' ||
      new URL(client.defaults.baseURL, location.href).protocol !== 'https:')) {
      throw new AuthProtectionError()
    }
    if (flag === 'false' || flag === undefined) return client.post(path, fields)
    if (flag !== 'true') throw new AuthProtectionError()

    let envelope
    try {
      const { data } = await client.get(endpoints.authPublicKey, {
        timeout: 10000,
      })
      envelope = await encryptAuth(fields, data)
    } catch {
      throw new AuthProtectionError()
    }
    return client.post(path, envelope)
  }

  return {
    signup: data => submit(endpoints.authSignup, data),
    login: data => submit(endpoints.authLogin, data),
    getMe: signal => client.get(endpoints.authMe, { signal }),
  }
}

export const { signup, login, getMe } = createAuthService(
  api, import.meta.env?.VITE_AUTH_ENCRYPTION_ENABLED, import.meta.env?.PROD,
)
