import { aiErrorMessage } from '../api/aiErrorMessage'
import { useState, useEffect } from 'react'

// The caller supplies a stable async function (all existing callers use module-level API functions).
export function useAsync(fn) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    let cancelled = false
    Promise.resolve().then(() => fn())
      .then(r => { if (!cancelled) setResult({ fn, data: r.data, error: '' }) })
      .catch(err => { if (!cancelled) setResult({ fn, data: null, error: aiErrorMessage(err, 'Something went wrong. Please try again.') }) })
    return () => { cancelled = true }
  }, [fn])
  if (result?.fn !== fn) return { data: null, loading: true, error: '' }
  return { data: result.data, loading: false, error: result.error }
}
