export class AuthProtectionError extends Error {
  constructor() {
    super('Cannot secure this request. Please reload and try again.')
  }
}

function base64(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
}

async function importWrappingKey(publicKey) {
  const pem = /^-----BEGIN PUBLIC KEY-----\s+([A-Za-z0-9+/=\s]+)\s+-----END PUBLIC KEY-----$/.exec(publicKey.trim())
  if (!pem) throw new AuthProtectionError()
  const der = Uint8Array.from(atob(pem[1].replace(/\s/g, '')), c => c.charCodeAt(0))
  const key = await crypto.subtle.importKey(
    'spki', der, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['wrapKey'],
  )
  if (key.algorithm.modulusLength < 2048) throw new AuthProtectionError()
  return key
}

export async function encryptAuth(fields, { keyId, publicKey, algorithm }) {
  if (algorithm !== 'RSA-OAEP-256' || typeof keyId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(keyId)) {
    throw new AuthProtectionError()
  }
  const wrappingKey = await importWrappingKey(publicKey)
  // Web Crypto requires extractability for wrapKey. Never export or persist the raw key.
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = new TextEncoder().encode(JSON.stringify({
    ...fields, timestamp: Date.now(), requestId: crypto.randomUUID(),
  }))
  try {
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, tagLength: 128 }, key, bytes)
    const wrapped = await crypto.subtle.wrapKey('raw', key, wrappingKey, 'RSA-OAEP')
    return { keyId, encryptedKey: base64(wrapped), iv: base64(iv), encryptedData: base64(data) }
  } finally {
    bytes.fill(0)
  }
}
