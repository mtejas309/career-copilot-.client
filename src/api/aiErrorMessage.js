import { apiMessage } from './errors.js'

export function aiErrorMessage(error, fallback) {
  return error?.response?.status === 503
    ? 'AI is currently unavailable. Please try again later.'
    : apiMessage(error, fallback)
}
