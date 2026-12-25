export function safeLink(value, allowDomain = false) {
  if (typeof value !== 'string' || !value || /[\s\\]/.test(value)) return undefined
  const bare = allowDomain && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#]|$)/i.test(value)
  try {
    const url = new URL(bare ? 'https://' + value : value)
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href
  } catch {
    return undefined
  }
}
