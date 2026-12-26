export function apiMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Check your connection.'
  const status = error?.response?.status
  if (status === 429 && error.response.data?.error === 'Daily AI limit reached')
    return 'Your daily AI allowance is used up. It resets at midnight UTC.'
  if (status === 429) return 'Too many requests. Please try again later.'
  if (status === 403) return 'You do not have permission to do that.'
  if (status >= 500) return 'Service unavailable. Please try again later.'
  return fallback
}
