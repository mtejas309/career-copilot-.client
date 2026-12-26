// Only a random change marker persists. The bearer never leaves memory.
let access = null
let epoch = 0
export const marker = 'cc-session'
export const currentToken = () => access
export const generation = () => epoch

export function changeSession(token) {
  epoch++
  access = token
  localStorage.removeItem('token')
  if (token) localStorage.setItem(marker, crypto.randomUUID())
  else localStorage.removeItem(marker)
}

export function replaceAccess(token) {
  if (!token || typeof token !== 'string') throw new Error('Invalid session response')
  access = token
}

// Web Locks serialize rotations across tabs sharing the same HttpOnly cookie.
export function sessionLock(operation) {
  return navigator.locks ? navigator.locks.request('cc-session-write', operation) : operation()
}
